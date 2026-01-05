const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("upgrade-v1-to-v2.test.js", function () {
    let vault, token, admin, user;

    beforeEach(async function () {
        [admin, user] = await ethers.getSigners();
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        token = await MockERC20.deploy();
        
        const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
        vault = await upgrades.deployProxy(TokenVaultV1, [await token.getAddress(), admin.address, 500], { kind: "uups" });

        // Mint and Approve
        await token.mint(user.address, ethers.parseUnits("1000", 18));
        await token.connect(user).approve(await vault.getAddress(), ethers.parseUnits("1000", 18));
    });

    it("should preserve user balances after upgrade", async function () {
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        expect(await vault.balanceOf(user.address)).to.equal(ethers.parseUnits("95", 18));
    });

    it("should preserve total deposits after upgrade", async function () {
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        expect(await vault.totalDeposits()).to.equal(ethers.parseUnits("95", 18));
    });

    it("should maintain admin access control after upgrade", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        expect(await vault.hasRole(await vault.DEFAULT_ADMIN_ROLE(), admin.address)).to.be.true;
    });

    it("should allow setting yield rate in V2", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        await vault.initializeV2(1000); // 10%
        await vault.setYieldRate(500);
        expect(await vault.getYieldRate()).to.equal(500);
    });

    it("should calculate yield correctly", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        await vault.initializeV2(1000);
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        
        await ethers.provider.send("evm_increaseTime", [31536000]); // 1 year
        await ethers.provider.send("evm_mine");

        const yield = await vault.getUserYield(user.address);
        // 95 tokens * 10% = 9.5 tokens
        expect(yield).to.be.closeTo(ethers.parseUnits("9.5", 18), ethers.parseUnits("0.1", 18));
    });

    it("should prevent non-admin from setting yield rate", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        await expect(vault.connect(user).setYieldRate(500)).to.be.reverted;
    });

    it("should allow pausing deposits in V2", async function () {
        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        await vault.initializeV2(1000);
        await vault.pauseDeposits();
        expect(await vault.isDepositsPaused()).to.be.true;
    });
});