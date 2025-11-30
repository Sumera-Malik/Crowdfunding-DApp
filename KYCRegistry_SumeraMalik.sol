// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * KYCRegistry_SumeraMalik
 * - Users submit KYC (name + CNIC)
 * - Admin (deployer) can approve / reject
 * - Anyone can query status / isVerified
 * - Admin can list pending requests (for the frontend table)
 */
contract KYCRegistry_SumeraMalik {
    enum Status { None, Pending, Approved, Rejected }

    struct Request {
        address user;
        string name;
        string cnic;
        Status status;
    }

    address public owner;
    mapping(address => Request) private requests;
    address[] private pendingList;

    event KYCSubmitted(address indexed user, string name, string cnic);
    event KYCApproved(address indexed user, string name);
    event KYCRejected(address indexed user, string reason);

    modifier onlyOwner() {
        require(msg.sender == owner, "not admin");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function submitKYC(string calldata name, string calldata cnic) external {
        Request storage r = requests[msg.sender];
        require(r.status != Status.Approved, "already approved");
        r.user = msg.sender;
        r.name = name;
        r.cnic = cnic;
        r.status = Status.Pending;
        pendingList.push(msg.sender);
        emit KYCSubmitted(msg.sender, name, cnic);
    }

    function approve(address user) external onlyOwner {
        Request storage r = requests[user];
        require(r.status == Status.Pending, "not pending");
        r.status = Status.Approved;
        emit KYCApproved(user, r.name);
    }

    function reject(address user, string calldata reason) external onlyOwner {
        Request storage r = requests[user];
        require(r.status == Status.Pending, "not pending");
        r.status = Status.Rejected;
        emit KYCRejected(user, reason);
    }

    function isVerified(address user) external view returns (bool) {
        return requests[user].status == Status.Approved;
    }

    function getRequest(address user) external view returns (
        address _user, string memory name, string memory cnic, Status status
    ) {
        Request storage r = requests[user];
        return (r.user, r.name, r.cnic, r.status);
    }

    // For admin table: enumerate pending
    function pendingCount() external view returns (uint256) { return pendingList.length; }
    function pendingAt(uint256 i) external view returns (address user, string memory name, string memory cnic, Status status) {
        address u = pendingList[i];
        Request storage r = requests[u];
        return (u, r.name, r.cnic, r.status);
    }
}
