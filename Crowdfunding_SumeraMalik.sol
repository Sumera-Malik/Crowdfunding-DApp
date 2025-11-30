// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IKYC {
    function isVerified(address user) external view returns (bool);
}

/**
 * Crowdfunding_SumeraMalik
 * - Only verified users (or admin) can create campaigns
 * - Anyone (even not verified) can contribute
 * - Auto-complete when goal reached; creator can withdraw
 * - Events for UI
 */
contract Crowdfunding_SumeraMalik {
    struct Campaign {
        address creator;
        string title;
        string description;
        uint256 goal;     // wei
        uint256 raised;   // wei
        bool withdrawn;
        bool active;      // false after completed or manually stopped in future
    }

    address public owner;
    IKYC public kyc;
    Campaign[] private campaigns;

    event CampaignCreated(uint256 indexed id, address indexed creator, string title, uint256 goal);
    event ContributionReceived(uint256 indexed id, address indexed from, uint256 amount, uint256 totalRaised);
    event CampaignCompleted(uint256 indexed id, uint256 totalRaised);
    event FundsWithdrawn(uint256 indexed id, address indexed to, uint256 amount);

    modifier onlyOwner() { require(msg.sender == owner, "not admin"); _; }
    modifier onlyCreator(uint256 id) { require(msg.sender == campaigns[id].creator, "not creator"); _; }

    constructor(address kycRegistry) {
        owner = msg.sender;
        kyc = IKYC(kycRegistry);
    }

    // --- Create ---
    function createCampaign(
        string calldata title,
        string calldata description,
        uint256 goalEth // expressed in WEI? -> we'll pass wei from UI using parseEther
    ) external {
        require(goalEth > 0, "invalid goal");
        require(kyc.isVerified(msg.sender) || msg.sender == owner, "not verified");

        campaigns.push(Campaign({
            creator: msg.sender,
            title: title,
            description: description,
            goal: goalEth,
            raised: 0,
            withdrawn: false,
            active: true
        }));

        emit CampaignCreated(campaigns.length - 1, msg.sender, title, goalEth);
    }

    // --- Contribute ---
    function contribute(uint256 id) external payable {
        Campaign storage c = campaigns[id];
        require(c.active, "not active");
        require(!c.withdrawn, "already withdrawn");
        require(msg.value > 0, "zero value");

        c.raised += msg.value;
        emit ContributionReceived(id, msg.sender, msg.value, c.raised);

        if (c.raised >= c.goal) {
            c.active = false; // mark as completed
            emit CampaignCompleted(id, c.raised);
        }
    }

    // --- Withdraw (creator) ---
    function withdraw(uint256 id) external onlyCreator(id) {
        Campaign storage c = campaigns[id];
        require(!c.withdrawn, "already withdrawn");
        require(!c.active && c.raised > 0, "not completed");
        c.withdrawn = true;
        (bool ok, ) = c.creator.call{value: c.raised}("");
        require(ok, "transfer failed");
        emit FundsWithdrawn(id, c.creator, c.raised);
    }

    // --- Views ---
    function getCampaignCount() external view returns (uint256) {
        return campaigns.length;
    }

    function getCampaign(uint256 id) external view returns (
        address creator,
        string memory title,
        string memory description,
        uint256 goal,
        uint256 raised,
        bool active,
        bool withdrawn
    ) {
        Campaign storage c = campaigns[id];
        return (c.creator, c.title, c.description, c.goal, c.raised, c.active, c.withdrawn);
    }
}
