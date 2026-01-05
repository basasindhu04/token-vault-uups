# Token Vault: Multi-Stage UUPS Upgradeable System

A secure, gas-efficient, and upgradeable token vault system implemented using the **Universal Upgradeable Proxy Standard (UUPS)**. This project demonstrates a 3-stage evolution of a DeFi vault, transitioning from a basic fee-based deposit system to a complex yield-bearing vault with time-locked withdrawals.

## 🚀 System Architecture

### Version 1: The Foundation
* **Core Logic:** Basic deposit and withdrawal functionality.
* **Fee Mechanism:** Automatic 5% deduction on deposits for treasury management.
* **Security:** Initialized with OpenZeppelin's `AccessControl` and `ReentrancyGuard`.
* **Standard:** UUPS (ERC-1967) for high gas efficiency.

### Version 2: The Yield Engine
* **Yield Generation:** Introduced a global `yieldRate` and time-based yield calculation.
* **State Preservation:** Successfully migrated V1 balances while adding new storage variables.
* **Emergency Controls:** Implemented `Pausable` logic to freeze deposits during market volatility.
* **Access Control:** Added `PAUSER_ROLE` for granular operational management.

### Version 3: The Security Layer
* **Withdrawal Delay:** Introduced a mandatory time-lock on withdrawals to prevent bank runs.
* **Request System:** A two-step "Request-Execute" workflow for asset security.
* **Emergency Exit:** Direct `emergencyWithdraw` function that bypasses the delay while forfeiting pending requests.

---

## 🛠 Technical Implementation Details

### Storage Layout & Safety
To prevent **Storage Collisions** during upgrades, this project strictly follows UUPS storage management best practices using **Storage Gaps**.

* **V1 Gap:** `uint256[50]`
* **V2 Gap:** `uint256[48]`
* **V3 Gap:** `uint256[46]`

### Initializer Chain
Uses the **Unchained Initializer Pattern** with `reinitializer(version)` to ensure:
1. One-time initialization per version
2. Proxy safety from unauthorized initialization
3. Proper C3 Linearization compliance

---

## 🧪 Testing & Validation

A **22-test battery** verifies:
* Fee deductions
* Yield calculations
* Withdrawal time-lock logic
* Upgrade safety and role persistence

### Running the Suite
```bash
npm install
npx hardhat compile
npx hardhat test


## 🧪 Testing & Validation
...existing content...

---

## 📜 Access Control Design

| Role | Responsibility |
|------|---------------|
| DEFAULT_ADMIN_ROLE | Manages all roles and critical vault parameters |
| UPGRADER_ROLE | Authorizes proxy upgrades |
| PAUSER_ROLE | Pauses/unpauses deposits |

---

## 🏁 Conclusion

This project demonstrates a production-grade approach to upgradeable smart contracts using OpenZeppelin’s UUPS standard, ensuring long-term security, flexibility, and maintainability.
