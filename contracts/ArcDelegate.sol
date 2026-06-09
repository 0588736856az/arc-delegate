// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Liquid delegation: users deposit voting weight (USDC), delegate to a representative, who votes on proposals.
// Voting weight follows the delegation chain (one hop). Used to tally simple yes/no proposals.
contract ArcDelegate {
    mapping(address => uint256) public weight;       // self weight
    mapping(address => address) public delegateOf;   // who I delegate to
    mapping(address => uint256) public received;     // delegated-in weight
    struct Proposal { address creator; string title; uint256 yes; uint256 no; uint256 endTime; bool closed; uint256 createdAt; }
    Proposal[] public proposals;
    mapping(uint256 => mapping(address => bool)) public voted;
    event WeightAdded(address indexed u, uint256 amount);
    event Delegated(address indexed from, address indexed to);
    event ProposalCreated(uint256 indexed id, string title);
    event Voted(uint256 indexed id, address voter, bool support, uint256 power);
    function addWeight() external payable { require(msg.value>0,"no"); weight[msg.sender]+=msg.value; emit WeightAdded(msg.sender,msg.value); }
    function withdrawWeight(uint256 amount) external {
        require(weight[msg.sender]>=amount && delegateOf[msg.sender]==address(0), "Undelegate first");
        weight[msg.sender]-=amount;
        (bool ok,)=payable(msg.sender).call{value:amount}(""); require(ok,"f");
    }
    function delegate(address to) external {
        require(to != msg.sender && delegateOf[msg.sender]==address(0), "Already delegated");
        delegateOf[msg.sender] = to; received[to] += weight[msg.sender];
        emit Delegated(msg.sender, to);
    }
    function undelegate() external {
        address to = delegateOf[msg.sender];
        require(to != address(0), "Not delegated");
        received[to] -= weight[msg.sender]; delegateOf[msg.sender] = address(0);
    }
    function votingPower(address u) public view returns (uint256) {
        if (delegateOf[u] != address(0)) return 0; // delegated away
        return weight[u] + received[u];
    }
    function create(string calldata title, uint256 durationHours) external {
        proposals.push(Proposal(msg.sender, title, 0, 0, block.timestamp + durationHours*1 hours, false, block.timestamp));
        emit ProposalCreated(proposals.length-1, title);
    }
    function vote(uint256 id, bool support) external {
        Proposal storage p = proposals[id];
        require(block.timestamp < p.endTime && !p.closed && !voted[id][msg.sender], "Cannot vote");
        uint256 power = votingPower(msg.sender);
        require(power > 0, "No power");
        voted[id][msg.sender] = true;
        if (support) p.yes += power; else p.no += power;
        emit Voted(id, msg.sender, support, power);
    }
    function getProposal(uint256 id) external view returns (Proposal memory) { return proposals[id]; }
    function totalProposals() external view returns (uint256) { return proposals.length; }
}