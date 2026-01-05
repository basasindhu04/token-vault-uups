// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

import "./TokenVaultV2.sol";

contract TokenVaultV3 is TokenVaultV2 {
    struct WithdrawalRequest {
        uint256 amount;
        uint256 requestTime;
    }

    uint256 public withdrawalDelay;
    mapping(address => WithdrawalRequest) public withdrawalRequests;

    /**
     * @custom:oz-upgrades-validate-as-initializer
     */
    function initializeV3(uint256 _delaySeconds) public reinitializer(3) {
        // Linearized order: Direct parent first, then base utilities
        __TokenVaultV2_init_unchained(yieldRate); 
        __ReentrancyGuard_init(); 
        
        withdrawalDelay = _delaySeconds;
    }

    function setWithdrawalDelay(uint256 _delaySeconds) external onlyRole(DEFAULT_ADMIN_ROLE) {
        withdrawalDelay = _delaySeconds;
    }

    function getWithdrawalDelay() external view returns (uint256) { 
        return withdrawalDelay; 
    }

    function requestWithdrawal(uint256 amount) external {
        require(_balances[msg.sender] >= amount, "Insufficient balance");
        
        // Per requirement: New withdrawal request should cancel previous pending request
        withdrawalRequests[msg.sender] = WithdrawalRequest({
            amount: amount,
            requestTime: block.timestamp
        });
    }

    function executeWithdrawal() external returns (uint256) {
        WithdrawalRequest storage request = withdrawalRequests[msg.sender];
        require(request.amount > 0, "No request pending");
        require(block.timestamp >= request.requestTime + withdrawalDelay, "Delay period not met");

        uint256 amount = request.amount;
        delete withdrawalRequests[msg.sender];
        
        _balances[msg.sender] -= amount;
        _totalDeposits -= amount;
        token.transfer(msg.sender, amount);
        
        return amount;
    }

    function emergencyWithdraw() external returns (uint256) {
        uint256 amount = _balances[msg.sender];
        require(amount > 0, "No balance");
        
        _balances[msg.sender] = 0;
        _totalDeposits -= amount;
        
        // Clear pending request if it exists
        delete withdrawalRequests[msg.sender];
        
        token.transfer(msg.sender, amount);
        return amount;
    }

    function getImplementationVersion() external pure override returns (string memory) { 
        return "V3"; 
    }

    function getWithdrawalRequest(address user) external view returns (uint256 amount, uint256 requestTime) {
        WithdrawalRequest storage request = withdrawalRequests[user];
        return (request.amount, request.requestTime);
    }

    // Storage Gap: Reduced by 2 slots to account for 'withdrawalDelay' and 'withdrawalRequests' mapping
    // V2 gap was 48. 48 - 2 = 46.
    uint256[46] private __gapV3;
}