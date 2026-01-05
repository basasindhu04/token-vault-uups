const { ethers, upgrades } = require("hardhat");

async function main() {
  const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
  const vault = await upgrades.deployProxy(TokenVaultV1, ["TOKEN_ADDRESS", "ADMIN_ADDRESS", 500], { kind: "uups" });
  await vault.waitForDeployment();
  console.log("Vault V1 deployed to:", await vault.getAddress());
}
main();