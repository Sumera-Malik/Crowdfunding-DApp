Crowdfunding DApp — Solidity + Hardhat + React + MetaMask

This project is a fully functional Decentralized Crowdfunding Application (DApp) that supports:
On-chain KYC verification
Campaign creation by verified users
ETH contributions by donors
Automatic goal tracking
Fund withdrawal by campaign creators once target is reached

It demonstrates end-to-end Web3 development using Solidity, Hardhat, React, ethers.js, and MetaMask connected to a local blockchain.

Features
KYC System
Users submit name + CNIC using submitKYC()
Admin views pending requests
Admin approves → user becomes "KYC Approved"
(Shown in screenshots on pages 4–6 of the PDF) 

Report
Crowdfunding System
Verified users can:
✔ Create campaigns (title, goal, description)
✔ Withdraw funds when the goal is reached
Contributors can donate ETH to active campaigns
(Campaign creation & donation flow shown on pages 7–8) 

Report
Technology Stack
Component	Description
Frontend	React.js + ethers.js
Smart Contracts	Solidity (Hardhat Framework)
Local Blockchain	Hardhat Node (http://127.0.0.1:8545)
Wallet	MetaMask connected to Chain ID 31337
Tools	VS Code, Node.js, Hardhat Console

(Defined in report page 1) 

Smart Contracts Used
1. KYCRegistry_SumeraMalik.sol
Stores KYC submissions
Allows admin approval of users
2. Crowdfunding_SumeraMalik.sol
Creates and stores fundraising campaigns
Accepts ETH contributions
Allows creators to withdraw funds after reaching the goal
Functional Flow
User submits KYC → pending list
Admin approves → user becomes verified
Verified user creates campaign
Contributors donate ETH
Goal reached → creator withdraws funds
(All steps visually shown in the screenshots across pages 4–9)

Testing Environment
Item	Detail
Hardhat Node	http://127.0.0.1:8545
Deployed Contracts	KYCRegistry_SumeraMalik, Crowdfunding_SumeraMalik
Test Accounts	#0 = Admin, #1 = User, #2–#5 = Contributors
Browser	Chrome + MetaMask
Frontend	http://localhost:3000
(Shown on page 2) 

Report
Screenshots Overview
PDF includes the following stages:
KYC submission started
Pending KYC in admin panel
Admin approval
Campaign created
Contributor donates 1 ETH
Goal reached → Completed
Creator withdraws funds
(Images on pages 3–9 of your report) 

Conclusion
The DApp fulfills all requirements:
Smart contracts deployed & tested successfully
React & ethers.js integrated smoothly
Full KYC + crowdfunding flow works end-to-end

MetaMask interactions validated on local blockchain
