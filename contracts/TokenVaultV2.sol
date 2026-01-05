// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

import "./TokenVaultV1.sol";
import "@openzeppelin/contracts-upgradeable/utils/PausableUpgradeable.sol";

contract TokenVaultV2 is TokenVaultV1, PausableUpgradeable {
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    uint256 public yieldRate; 
    mapping(address => uint256) public lastClaimTime;

    /**
     * @custom:oz-upgrades-validate-as-initializer
     */
    function initializeV2(uint256 _yieldRate) public reinitializer(2) {
        __ReentrancyGuard_init(); 
        __Pausable_init(); 
        __TokenVaultV2_init_unchained(_yieldRate);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    function __TokenVaultV2_init_unchained(uint256 _yieldRate) internal onlyInitializing {
        yieldRate = _yieldRate;
    }

    function setYieldRate(uint256 _yieldRate) external onlyRole(DEFAULT_ADMIN_ROLE) {
        yieldRate = _yieldRate;
    }

    function getYieldRate() external view returns (uint256) { return yieldRate; }

    function getUserYield(address user) external view returns (uint256) {
        if (lastClaimTime[user] == 0 || _balances[user] == 0) return 0;
        uint256 timeElapsed = block.timestamp - lastClaimTime[user];
        return (_balances[user] * yieldRate * timeElapsed) / (365 days * 10000);
    }

    function claimYield() external returns (uint256) {
        uint256 yieldAmount = this.getUserYield(msg.sender);
        require(yieldAmount > 0, "No yield available");
        lastClaimTime[msg.sender] = block.timestamp;
        _balances[msg.sender] += yieldAmount;
        _totalDeposits += yieldAmount;
        return yieldAmount;
    }

    function deposit(uint256 amount) external override nonReentrant {
        require(!paused(), "Deposits paused");
        if (lastClaimTime[msg.sender] == 0) lastClaimTime[msg.sender] = block.timestamp;
        
        uint256 fee = (amount * depositFee) / 10000;
        uint256 netAmount = amount - fee;
        token.transferFrom(msg.sender, address(this), amount);
        _balances[msg.sender] += netAmount;
        _totalDeposits += netAmount;
    }

    function getImplementationVersion() external pure virtual override returns (string memory) { return "V2"; }
    function pauseDeposits() external onlyRole(PAUSER_ROLE) { _pause(); }
    function unpauseDeposits() external onlyRole(PAUSER_ROLE) { _unpause(); }
    function isDepositsPaused() external view returns (bool) { return paused(); }

    uint256[48] private __gapV2;
}