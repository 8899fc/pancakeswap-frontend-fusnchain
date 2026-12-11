# 📊 FusnSwap 前端项目分析报告

> FusnChain 上仅部署了 Swap 核心合约。农场/矿池/彩票等未部署。

---

## 一、项目概览

基于 PancakeSwap Fork，为 FusnChain 定制的 DEX 前端。

| 属性          | 值                                 |
| ------------- | ---------------------------------- |
| 项目名称      | `pancake-frontend` / FusnSwap      |
| 框架          | Next.js 12 + React 18 + TypeScript |
| Web3          | ethers.js v5 + wagmi v0.6          |
| 状态管理      | Redux Toolkit + Jotai              |
| 构建          | Turborepo Monorepo + Yarn          |
| RPC           | `https://rpc.fusn.info`            |
| 浏览器        | `https://scan.fusn.network`        |
| FUSN Chain ID | 8379（主网）/ 725700（测试网）     |

---

## 二、功能可用性

| 功能       | 路由                            |   状态    |
| ---------- | ------------------------------- | :-------: |
| Swap 兑换  | `/swap`                         |    ✅     |
| 限价单     | `/limit-orders`                 |    ✅     |
| 流动性     | `/liquidity`, `/add`, `/remove` |    ✅     |
| Info 数据  | `/info`                         |    ✅     |
| Farms 农场 | `/farms`                        | ❌ 未部署 |
| Pools 矿池 | `/pools`                        | ❌ 未部署 |
| Prediction | `/prediction`                   | ❌ 未部署 |
| Lottery    | `/lottery`                      | ❌ 未部署 |
| NFT        | `/nfts`                         | ❌ 未部署 |
| 其余       | IFO/Pottery/Voting/Profile 等   | ❌ 未部署 |

---

## 三、已部署合约（FUSN 主网）

| 合约          | 地址                                         |      交接      |
| ------------- | -------------------------------------------- | :------------: |
| **Factory**   | `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe` | ⚠️ feeToSetter |
| **Router**    | `0x1510747e1A2231f5B0b33804661A2d2602289CF1` |    ✅ 无需     |
| **Multicall** | `0x672e0035036f34c6D7615225f02C2AcF93A53c96` |    ✅ 无需     |

---

## 四、FUSN 链 Token

| Token | 地址                                         |
| ----- | -------------------------------------------- |
| WFUSN | `0x39DA1EdC75798eab229B7d92593E0A6684645A70` |
| USDT  | `0x8512e197aFbd5A8E81A2Fe836A64F94F8A519611` |
| USDC  | `0x23E535391ab0FbB0c897f2264AD8eE26bBA65624` |
| LUMA  | `0x5A108A944712A06e940CFe9590427190552d3957` |
| PF    | `0xd68DAeE70De4C035768c3013Bcd03814Ae0bE53f` |

---

## 五、Factory 权限

唯一需要关注的链上权限。feeToSetter 是一个 EOA，由私钥控制。

```bash
# 查询
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeTo()(address)" \
  --rpc-url https://rpc.fusn.info
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeToSetter()(address)" \
  --rpc-url https://rpc.fusn.info

# 转移
cast send 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe \
  "setFeeToSetter(address)" <新多签地址> \
  --rpc-url https://rpc.fusn.info --private-key <部署者私钥>
```

---

## 六、配置要点

- `SUPPORT_ONLY_FUSN = [ChainId.FUSN]` — 仅 FUSN 主网
- 滑点默认 0.5%，费率 0.25%
- 交易截止 20 分钟
- 支持 12 种钱包

---

## 七、命令

```bash
yarn && yarn dev          # 开发
yarn build && yarn start  # 生产
```

---

## 八、相关文档

| 文件                   | 内容          |
| ---------------------- | ------------- |
| `07-HANDOVER.md`          | 权限交接清单  |
| `08-QUERY_PERMISSIONS.md` | cast 查询命令 |
