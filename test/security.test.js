const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenVault Security Tests", function () {
    let vault, token, admin, attacker;

    beforeEach(async function () {
        [admin, attacker] = await ethers.getSigners();
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        token = await MockERC20.deploy();

        const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
        vault = await upgrades.deployProxy(
            TokenVaultV1, 
            [await token.getAddress(), admin.address, 500], 
            { kind: "uups" }
        );
    });

    it("should prevent direct initialization of implementation contracts", async function () {
        const V1ImplAddress = await upgrades.erc1967.getImplementationAddress(await vault.getAddress());
        const v1Impl = await ethers.getContractAt("TokenVaultV1", V1ImplAddress);
        
        // Should revert because _disableInitializers() is in the constructor
        await expect(
            v1Impl.initialize(await token.getAddress(), attacker.address, 500)
        ).to.be.revertedWithCustomError(v1Impl, "InvalidInitialization");
    });

    it("should prevent unauthorized upgrades", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2", attacker);
        await expect(
            upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2)
        ).to.be.reverted; // AccessControl will revert for missing UPGRADER_ROLE
    });

    it("should prevent reinitialization", async function () {
        await expect(
            vault.initialize(await token.getAddress(), admin.address, 500)
        ).to.be.revertedWithCustomError(vault, "InvalidInitialization");
    });
});