// src/App.js
import React, { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import KYCRegistry from "./KYCRegistry.json";
import Crowdfunding from "./Crowdfunding.json";
import addrs from "./contract-addresses.json";
import "./styles.css"; // or "./App.css" if that's your file name

const STUDENT = { name: "Sumera Malik", roll: "I211579" };

export default function App() {
  // wallet / provider
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState("0.0000");

  // contracts (addresses from JSON)
  const kycAddr = addrs.KYCRegistry;
  const crowdAddr = addrs.Crowdfunding;

  // UI + state
  const [status, setStatus] = useState("");

  // KYC state
  const [kycStatus, setKycStatus] = useState("None"); // None | Pending | Approved | Rejected
  const [kycName, setKycName] = useState("");
  const [kycCnic, setKycCnic] = useState("");
  const [pending, setPending] = useState([]); // {user,name,cnic,status}

  // Campaign state
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [goalEth, setGoalEth] = useState("");
  const [camps, setCamps] = useState([]); // {id,title,description,goal,raised,active,withdrawn,creator,canWithdraw}

  // ---------- provider helpers ----------
  const getProvider = async () => {
    if (!window.ethereum) throw new Error("MetaMask not found");
    return new ethers.BrowserProvider(window.ethereum);
  };

  const getKycRO = async () =>
    new ethers.Contract(kycAddr, KYCRegistry.abi, await getProvider());

  const getKycRW = async () => {
    const p = await getProvider();
    await p.send("eth_requestAccounts", []);
    return new ethers.Contract(kycAddr, KYCRegistry.abi, await p.getSigner());
  };

  const getCrowdRO = async () =>
    new ethers.Contract(crowdAddr, Crowdfunding.abi, await getProvider());

  const getCrowdRW = async () => {
    const p = await getProvider();
    await p.send("eth_requestAccounts", []);
    return new ethers.Contract(crowdAddr, Crowdfunding.abi, await p.getSigner());
  };

  // ---------- auto connect + switch to 31337 ----------
  useEffect(() => {
    (async () => {
      try {
        await window.ethereum?.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x7a69" }], // 31337
        });
      } catch {}
      try {
        const p = await getProvider();
        const accs = await p.send("eth_requestAccounts", []);
        const a = accs?.[0] || "";
        setAccount(a);
        if (a) setBalance(ethers.formatEther(await p.getBalance(a)));
      } catch (e) {
        console.warn(e);
      }
    })();
  }, []);

  // ---------- load chain data ----------
  const load = useMemo(() => async () => {
    try {
      const p = await getProvider();
      const accs = await p.listAccounts();
      const a = accs.length ? accs[0].address : "";
      setAccount(a);
      if (a) setBalance(ethers.formatEther(await p.getBalance(a)));

      // KYC status for active account
      const k = await getKycRO();
      if (a) {
        const r = await k.getRequest(a);
        // enum Status { None, Pending, Approved, Rejected }
        const st = ["None", "Pending", "Approved", "Rejected"][Number(r[3] || 0)];
        setKycStatus(st);
      } else {
        setKycStatus("None");
      }

      // Admin pending list (show rows; buttons will revert if caller isn't admin)
      const pc = Number(await k.pendingCount());
      const rows = [];
      for (let i = 0; i < pc; i++) {
        const row = await k.pendingAt(i); // returns (user,name,cnic,status)
        rows.push({
          user: row[0],
          name: row[1],
          cnic: row[2],
          status: ["None", "Pending", "Approved", "Rejected"][Number(row[3])],
        });
      }
      setPending(rows);

      // Campaigns
      const c = await getCrowdRO();
      const n = Number(await c.getCampaignCount());
      const arr = [];
      for (let i = 0; i < n; i++) {
        const C = await c.getCampaign(i);
        const creator = C[0];
        const goal = C[3];
        const raised = C[4];
        const active = C[5];
        const withdrawn = C[6];

        arr.push({
          id: i,
          title: C[1],
          description: C[2],
          goal: ethers.formatEther(goal),
          raised: ethers.formatEther(raised),
          active,
          withdrawn,
          creator,
          canWithdraw:
            creator.toLowerCase() === a?.toLowerCase() &&
            !withdrawn &&
            !active &&
            raised >= goal,
        });
      }
      setCamps(arr);

      setStatus("");
    } catch (e) {
      console.error(e);
      setStatus(e.message);
    }
  }, [kycAddr, crowdAddr]);

  useEffect(() => { load(); }, [load]);

  // ---------- KYC actions (correct function names) ----------
  async function submitKYC() {
    try {
      setStatus("Submitting KYC…");
      const k = await getKycRW();
      // ✅ correct Solidity function name
      const tx = await k.submitKYC(kycName, kycCnic);
      await tx.wait();
      setKycName(""); setKycCnic("");
      setStatus("KYC submitted."); load();
    } catch (e) {
      console.error(e);
      setStatus("Error submitting KYC");
    }
  }

  async function approve(user) {
    try {
      setStatus("Approving…");
      const k = await getKycRW();
      const tx = await k.approve(user);
      await tx.wait();
      setStatus("KYC approved."); load();
    } catch (e) {
      console.error(e);
      setStatus("Approval failed (maybe not pending or not admin)");
    }
  }

  async function reject(user) {
    try {
      setStatus("Rejecting…");
      const k = await getKycRW();
      const tx = await k.reject(user, "Not matched");
      await tx.wait();
      setStatus("KYC rejected."); load();
    } catch (e) {
      console.error(e);
      setStatus("Rejection failed (maybe not pending or not admin)");
    }
  }

  // ---------- Campaign actions ----------
  async function createCampaign() {
    try {
      setStatus("Creating campaign…");
      const c = await getCrowdRW();
      const goalWei = ethers.parseEther(goalEth || "0");
      const tx = await c.createCampaign(title, desc, goalWei);
      await tx.wait();
      setTitle(""); setDesc(""); setGoalEth("");
      setStatus("Campaign created."); load();
    } catch (e) {
      console.error(e);
      setStatus("Error creating campaign (check KYC / admin)");
    }
  }

  async function contribute(id, ethStr) {
    try {
      setStatus("Sending contribution…");
      const c = await getCrowdRW();
      const tx = await c.contribute(id, { value: ethers.parseEther(ethStr) });
      await tx.wait();
      setStatus("Contribution confirmed."); load();
    } catch (e) {
      console.error(e);
      setStatus("Contribution failed");
    }
  }

  async function withdraw(id) {
    try {
      setStatus("Withdrawing…");
      const c = await getCrowdRW();
      const tx = await c.withdraw(id);
      await tx.wait();
      setStatus("Withdrawal complete."); load();
    } catch (e) {
      console.error(e);
      setStatus("Withdraw failed (creator only / goal not met)");
    }
  }

  // ---------- UI helpers ----------
  const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—");

  return (
    <div className="page">
      <header className="header">
        <div className="title">💠 Crowdfunding DApp — <span>{STUDENT.name}</span> <small className="muted">(Roll {STUDENT.roll})</small></div>
        <div className="chip">Wallet: {short(account)} | {Number(balance).toFixed(4)} ETH</div>
      </header>

      <main className="container">
        <section className="card status">
          <div><b>Status:</b> {status || "Ready"}</div>
        </section>

        {/* KYC */}
        <section className="card">
          <div className="card-title">KYC</div>
          <div className="muted">Your KYC status: <b>{kycStatus}</b></div>
          {kycStatus !== "Approved" && (
            <div className="row mt">
              <input className="input" placeholder="Full name" value={kycName} onChange={e=>setKycName(e.target.value)} />
              <input className="input" placeholder="CNIC" value={kycCnic} onChange={e=>setKycCnic(e.target.value)} />
              <button className="btn primary" onClick={submitKYC} disabled={!kycName || !kycCnic}>Submit KYC</button>
            </div>
          )}

          <div className="subhead">Admin — Pending Requests</div>
          <div className="table">
            <div className="thead"><div>Name</div><div>CNIC</div><div>User</div><div>Action</div></div>
            {pending.length === 0 && <div className="muted">No pending requests.</div>}
            {pending.map((p, i) => (
              <div className="trow" key={i}>
                <div>{p.name}</div>
                <div>{p.cnic}</div>
                <div className="mono">{short(p.user)}</div>
                <div className="row">
                  <button className="btn primary" disabled={p.status !== "Pending"} onClick={()=>approve(p.user)}>Approve</button>
                  <button className="btn warn" disabled={p.status !== "Pending"} onClick={()=>reject(p.user)}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Create Campaign */}
        <section className="card">
          <div className="card-title">Create Campaign</div>
          <div className="row">
            <input className="input" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
            <input className="input" placeholder="Goal (ETH)" value={goalEth} onChange={e=>setGoalEth(e.target.value)} />
          </div>
          <textarea className="input mt" rows={3} placeholder="Description" value={desc} onChange={e=>setDesc(e.target.value)} />
          <div className="row mt">
            <button className="btn primary" onClick={createCampaign} disabled={!title || !goalEth}>Create</button>
          </div>
        </section>

        {/* Campaigns */}
        <section className="card">
          <div className="card-title">Campaigns</div>
          <div className="table">
            <div className="thead">
              <div>Title</div><div>Goal / Raised (ETH)</div><div>Status</div><div>Creator</div><div>Actions</div>
            </div>
            {camps.length === 0 && <div className="muted">No campaigns yet.</div>}
            {camps.map((c) => {
              const completed = !c.active && !c.withdrawn;
              const statusText = c.withdrawn ? "Withdrawn" : completed ? "Completed" : "Active";
              return (
                <div className="trow" key={c.id}>
                  <div>
                    <div className="bold">{c.title}</div>
                    <div className="muted small">{c.description}</div>
                  </div>
                  <div>{Number(c.goal).toFixed(3)} / {Number(c.raised).toFixed(3)}</div>
                  <div>{statusText}</div>
                  <div className="mono">{short(c.creator)}</div>
                  <div className="row">
                    <Contrib onSend={(eth)=>contribute(c.id, eth)} disabled={!c.active || c.withdrawn} />
                    {c.canWithdraw && <button className="btn primary" onClick={()=>withdraw(c.id)}>Withdraw</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="footer">
        Developed by <b>{STUDENT.name}</b> — <span className="mono">{STUDENT.roll}</span>
      </footer>
    </div>
  );
}

function Contrib({ onSend, disabled }) {
  const [eth, setEth] = useState("");
  return (
    <div className="row">
      <input className="input" style={{width:120}} placeholder="ETH" value={eth} onChange={e=>setEth(e.target.value)} />
      <button className="btn" disabled={disabled || !eth} onClick={()=>onSend(eth)}>Contribute</button>
    </div>
  );
}
