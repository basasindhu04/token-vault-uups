const { ethers, upgrades } = require("hardhat");

async function main() {
  // Replace this with the address of your deployed V1 proxy
  const PROXY_ADDRESS = "YOUR_V1_PROXY_ADDRESS_HERE"; 

  console.log("Upgrading TokenVault to V2...");

  const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
  
  // 1. Upgrade the proxy to V2
  const vaultV2 = await upgrades.upgradeProxy(PROXY_ADDRESS, TokenVaultV2);
  
  // 2. Initialize V2 logic (e.g., set yield to 10% = 1000 bps)
  await vaultV2.initializeV2(1000);

  console.log("Vault upgraded to V2 at:", await vaultV2.getAddress());
  console.log("Implementation Version:", await vaultV2.getImplementationVersion());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });