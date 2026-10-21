# 🔑 FusnSwap 合约权限交接文档

> ⚠️ FUSN 链上仅部署了 3 个核心 Swap 合约。
> MasterChef（农场）、CakeVault（矿池金库）、Lottery（彩票）等均未部署。
> 前端虽保留这些页面的 UI 代码，但不能使用。

---

## 一、已部署合约

| #   | 合约          | FUSN 主网地址                                |     需要交接？      |
| --- | ------------- | -------------------------------------------- | :-----------------: |
| 1   | **Factory**   | `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe` | ⚠️ 仅 `feeToSetter` |
| 2   | **Router**    | `0x1510747e1A2231f5B0b33804661A2d2602289CF1` |        ✅ 无        |
| 3   | **Multicall** | `0x672e0035036f34c6D7615225f02C2AcF93A53c96` |        ✅ 无        |

---

## 二、Factory 权限 —— 唯一需要交接的

| 角色            | 函数                   | 用途                                                   | 风险 |
| --------------- | ---------------------- | ------------------------------------------------------ | :--: |
| **feeToSetter** | `setFeeTo(addr)`       | 设置协议费接收地址。开启后每笔 swap 0.05% 转给 `feeTo` |  🔴  |
| **feeToSetter** | `setFeeToSetter(addr)` | 转移 `feeToSetter` 身份，**交出后不可逆**              |  🔴  |

### 查询当前状态

```bash
# 协议费接收地址（0x0 = 未开启）
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeTo()(address)" \
  --rpc-url https://rpc.fusn.info

# feeToSetter 在谁手里
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeToSetter()(address)" \
  --rpc-url https://rpc.fusn.info
```

### 交接操作

```bash
# 如果 feeToSetter 需要转移（部署者 EOA → 新多签）
cast send 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe \
  "setFeeToSetter(address)" <新多签地址> \
  --rpc-url https://rpc.fusn.info --private-key <部署者私钥>
```

---

## 三、Router + Multicall

无状态、无 owner、不可升级。✅ 无需任何交接。

---

## 四、交接清单

### 部署方需提供

- [ ] `feeToSetter` 地址的私钥/助记词（或直接在链上 transfer 给新地址）
- [ ] 前端部署的 Vercel/服务器账号密码
- [ ] 域名管理权限
- [ ] GitHub 仓库 Admin 权限
- [ ] Subgraph 管理权限
- [ ] Gelato 限价单 API Key（若启用）

### 接手方需确认

- [ ] `feeTo()` = `0x000...0000`（未开启协议费）
- [ ] `feeToSetter()` 已归属己方多签
- [ ] 前端能正常构建和部署
