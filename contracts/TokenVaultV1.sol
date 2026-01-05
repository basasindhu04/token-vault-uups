// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract TokenVaultV1 is 
    Initializable, 
    UUPSUpgradeable, 
    AccessControlUpgradeable, 
    ReentrancyGuardUpgradeable 
{
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");
    
    IERC20 public token;
    uint256 public depositFee; 
    uint256 internal _totalDeposits;
    mapping(address => uint256) internal _balances;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address _token, address _admin, uint256 _depositFee) external initializer {
        __AccessControl_init();
        __UUPSUpgradeable_init();
        __ReentrancyGuard_init();
        
        token = IERC20(_token);
        depositFee = _depositFee;

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(UPGRADER_ROLE, _admin);
    }

    function deposit(uint256 amount) external virtual nonReentrant {
        require(amount > 0, "Amount must be > 0");
        uint256 fee = (amount * depositFee) / 10000;
        uint256 netAmount = amount - fee;
        token.transferFrom(msg.sender, address(this), amount);
        _balances[msg.sender] += netAmount;
        _totalDeposits += netAmount;
    }

    function withdraw(uint256 amount) external virtual nonReentrant {
        require(_balances[msg.sender] >= amount, "Insufficient balance");
        _balances[msg.sender] -= amount;
        _totalDeposits -= amount;
        token.transfer(msg.sender, amount);
    }

    function balanceOf(address user) external view returns (uint256) { return _balances[user]; }
    function totalDeposits() external view returns (uint256) { return _totalDeposits; }
    function getDepositFee() external view returns (uint256) { return depositFee; }
    function getImplementationVersion() external pure virtual returns (string memory) { return "V1"; }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(UPGRADER_ROLE) {}

    uint256[50] private __gap;
}