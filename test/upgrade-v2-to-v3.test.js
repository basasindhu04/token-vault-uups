const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("upgrade-v2-to-v3.test.js", function () {
    let vault, token, admin, user;

    beforeEach(async function () {
        [admin, user] = await ethers.getSigners();
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        token = await MockERC20.deploy();
        
        const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
        vault = await upgrades.deployProxy(TokenVaultV1, [await token.getAddress(), admin.address, 500], { kind: "uups" });

        const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV2);
        await vault.initializeV2(1000);

        await token.mint(user.address, ethers.parseUnits("1000", 18));
        await token.connect(user).approve(await vault.getAddress(), ethers.parseUnits("1000", 18));
    });

    it("should preserve all V2 state after upgrade", async function () {
        await vault.setYieldRate(800);
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        expect(await vault.getYieldRate()).to.equal(800);
    });

    it("should allow setting withdrawal delay", async function () {
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        await vault.initializeV3(86400); // 1 day
        expect(await vault.getWithdrawalDelay()).to.equal(86400);
    });

    it("should handle withdrawal requests correctly", async function () {
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        await vault.connect(user).requestWithdrawal(ethers.parseUnits("50", 18));
        const request = await vault.getWithdrawalRequest(user.address);
        expect(request.amount).to.equal(ethers.parseUnits("50", 18));
    });

    it("should enforce withdrawal delay", async function () {
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        await vault.initializeV3(86400);
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        await vault.connect(user).requestWithdrawal(ethers.parseUnits("50", 18));
        await expect(vault.connect(user).executeWithdrawal()).to.be.revertedWith("Delay period not met");
    });

    it("should allow emergency withdrawals", async function () {
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        await vault.connect(user).emergencyWithdraw();
        expect(await vault.balanceOf(user.address)).to.equal(0);
    });

    it("should prevent premature withdrawal execution", async function () {
        const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
        vault = await upgrades.upgradeProxy(await vault.getAddress(), TokenVaultV3);
        await vault.initializeV3(86400);
        await vault.connect(user).deposit(ethers.parseUnits("100", 18));
        await vault.connect(user).requestWithdrawal(ethers.parseUnits("50", 18));
        // Fast forward only 1 hour
        await ethers.provider.send("evm_increaseTime", [3600]);
        await expect(vault.connect(user).executeWithdrawal()).to.be.reverted;
    });
});