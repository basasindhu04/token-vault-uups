const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenVaultV1.test.js", function () {
    let vault, token, admin, user;
    const FEE = 500; // 5%

    beforeEach(async function () {
        [admin, user] = await ethers.getSigners();
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        token = await MockERC20.deploy();
        
        const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
        vault = await upgrades.deployProxy(TokenVaultV1, [await token.getAddress(), admin.address, FEE], { kind: "uups" });

        // Grant tokens and approval to avoid "Insufficient Balance" errors
        await token.mint(user.address, ethers.parseUnits("1000", 18));
        await token.connect(user).approve(await vault.getAddress(), ethers.parseUnits("1000", 18));
    });

    it("should initialize with correct parameters", async function () {
        expect(await vault.getDepositFee()).to.equal(FEE);
        expect(await vault.hasRole(await vault.DEFAULT_ADMIN_ROLE(), admin.address)).to.be.true;
    });

    it("should allow deposits and update balances", async function () {
        const amount = ethers.parseUnits("100", 18);
        await vault.connect(user).deposit(amount);
        expect(await vault.balanceOf(user.address)).to.equal(ethers.parseUnits("95", 18));
    });

    it("should deduct deposit fee correctly", async function () {
        const amount = ethers.parseUnits("100", 18);
        await vault.connect(user).deposit(amount);
        expect(await vault.totalDeposits()).to.equal(ethers.parseUnits("95", 18));
    });

    it("should allow withdrawals and update balances", async function () {
        const amount = ethers.parseUnits("100", 18);
        await vault.connect(user).deposit(amount);
        await vault.connect(user).withdraw(ethers.parseUnits("95", 18));
        expect(await vault.balanceOf(user.address)).to.equal(0);
    });

    it("should prevent withdrawal of more than balance", async function () {
        await expect(vault.connect(user).withdraw(1)).to.be.revertedWith("Insufficient balance");
    });

    it("should prevent reinitialization", async function () {
        await expect(vault.initialize(await token.getAddress(), admin.address, FEE)).to.be.reverted;
    });
});