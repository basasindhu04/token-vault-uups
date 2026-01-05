const { ethers, upgrades } = require("hardhat");

async function main() {
  // Replace this with your proxy address
  const PROXY_ADDRESS = "YOUR_V1_PROXY_ADDRESS_HERE"; 

  console.log("Upgrading TokenVault to V3...");

  const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");

  // 1. Upgrade the proxy to V3
  const vaultV3 = await upgrades.upgradeProxy(PROXY_ADDRESS, TokenVaultV3);

  // 2. Initialize V3 logic (e.g., set delay to 1 day = 86400 seconds)
  await vaultV3.initializeV3(86400);

  console.log("Vault upgraded to V3 at:", await vaultV3.getAddress());
  console.log("Implementation Version:", await vaultV3.getImplementationVersion());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });