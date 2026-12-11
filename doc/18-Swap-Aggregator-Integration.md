# FUSN Swap 第三方聚合对接文档（自包含版）

| 项目 | 内容 |
| --- | --- |
| 文档版本 | v1.0 |
| 最后更新 | 2026-06 |
| 适用网络 | FUSN Mainnet（Chain ID `8379`） |
| 适用对象 | 只聚合 Swap（交易）能力的第三方 |
| 维护方 | FUSN Team |

> 本文档为完整的独立交付文档，所有地址、参数、ABI、规则均直接写在本文中，接收方无需访问 FUSN 的仓库或其他文档。

---

## 1. 结论先行

FUSN 链上 Swap 是 **PancakeSwap V2 / Uniswap V2 兼容**的 Router + Factory + Pair 架构：

- 交易入口：标准 `PancakeRouter02` 接口。
- 报价：`getAmountsOut` / `getAmountsIn`，或直接读取 Pair 储备。
- 交易对：由 Factory 通过 CREATE2 确定性创建。
- 聚合器无需依赖 FUSN 前端、私有 API 或 SDK 源码，按标准 Uniswap V2 方式接入即可。

---

## 2. 网络参数

| 参数 | 值 |
| --- | --- |
| Network Name | FUSN Mainnet |
| Chain ID | `8379`（十六进制 `0x20bb`） |
| Native Currency | FUSN，精度 18 |
| RPC（主） | `https://rpc.fusn.info` |
| RPC（备用） | `https://rpc.fusn.network` |
| Block Explorer | `https://scan.fusn.network` |
| Multicall 合约 | `0x672e0035036f34c6D7615225f02C2AcF93A53c96` |

链 ID 自检：

```bash
curl -s -X POST https://rpc.fusn.info \
  -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'
# 期望返回 {"jsonrpc":"2.0","id":1,"result":"0x20bb"}
```

---

## 3. 合约地址

| 合约 | 地址 | 说明 |
| --- | --- | --- |
| **Router02** | `0x1510747e1A2231f5B0b33804661A2d2602289CF1` | 报价、Swap、流动性入口 |
| **Factory** | `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe` | 创建 Pair、查询 Pair |
| **WFUSN** | `0x39Da1EdC75798EAB229B7D92593E0a6684645A70` | Wrapped FUSN，原生币包装地址 |
| **Pair Init Code Hash** | `0x6f82a825d9ef3dda734980dc490e2dd61514a0809a3c249cf92118a80d1ca977` | CREATE2 计算 Pair 地址使用，**不是 BSC 的值** |
| **协议费接收地址 `feeTo`** | `0xF8f5BB28cDAC067a489d89ea2735A9a040Adf41C` | 当前值，可能变更，链上实时读取 |
| **`feeToSetter`** | `0xcCC65b1d595B11259d6D0027a12a23d9539C8FE0` | 有权修改 `feeTo` 的地址 |

> 上述地址已通过链上字节码和只读调用核验。Router 的 `factory()` 返回 Factory 地址，`WETH()` 返回 WFUSN 地址。

---

## 4. 合约架构说明

```
用户 / 聚合器
      │
      ▼
Router02（0x1510...9CF1）── 报价、路由、Swap、加/撤流动性
      │
      ▼
Factory（0x750d...8DBe）── createPair / getPair / allPairs / feeTo
      │
      ▼
Pair（每个交易对一个合约）── getReserves / swap / mint / burn / sync / skim
      │
      ▼
Token（ERC20，原生币通过 WFUSN 包装）
```

- Router02 无 owner、无状态，仅做路由和校验。
- 每个交易对是一个独立的 Pair 合约，同时是 LP Token（ERC20，名称 `LP Token`，符号 `Cake-LP`，精度 18）。
- 原生 FUSN 在 Router 中以 WFUSN 地址参与 path，实际转账由 Router 自动 wrap/unwrap。

---

## 5. Pair 地址计算（CREATE2）

Pair 地址不需要链上查询，可离线确定性计算：

```solidity
pairAddress = CREATE2(
    deployer  = Factory 地址,
    salt      = keccak256(abi.encodePacked(token0, token1)),
    initCode  = Pair Init Code Hash
)
```

- `token0` / `token1` 必须按地址数值**从小到大排序**后再拼接。
- FUSN 参数：
  - Factory：`0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe`
  - Init Code Hash：`0x6f82a825d9ef3dda734980dc490e2dd61514a0809a3c249cf92118a80d1ca977`
- 已校验示例：WFUSN/USDT 的 CREATE2 结果与 `factory.getPair` 均为 `0x9B71A53D43113996dDC499857B6cA08B0636Dee7`。

TypeScript（ethers v5）计算示例：

```ts
import { getCreate2Address, keccak256, solidityPack } from 'ethers/lib/utils'

const FACTORY = '0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe'
const INIT_CODE_HASH = '0x6f82a825d9ef3dda734980dc490e2dd61514a0809a3c249cf92118a80d1ca977'

function sortTokens(a: string, b: string): [string, string] {
  return a.toLowerCase() < b.toLowerCase() ? [a, b] : [b, a]
}

export function computePairAddress(tokenA: string, tokenB: string): string {
  const [token0, token1] = sortTokens(tokenA, tokenB)
  const salt = keccak256(solidityPack(['address', 'address'], [token0, token1]))
  return getCreate2Address(FACTORY, salt, INIT_CODE_HASH)
}
```

也可以直接链上查询：

```solidity
function getPair(address tokenA, address tokenB) external view returns (address pair);
// 不存在时返回 0x0000000000000000000000000000000000000000
```

---

## 6. 已知 Token 信息

| Token | 地址 | 精度 | 说明 |
| --- | --- | --- | --- |
| WFUSN | `0x39Da1EdC75798EAB229B7D92593E0a6684645A70` | 18 | Wrapped FUSN |
| USDT | `0x8512E197AFBd5a8e81a2FE836a64f94f8a519611` | 18 | 注意不是 6 位精度 |

**重要：**

- FUSN 链上 token 精度不统一，**必须调用 token 合约 `decimals()` 动态获取**，禁止硬编码 6 或 18。
- 原生 FUSN 在 path 中一律使用 WFUSN 地址。
- 交易对发现应以 Factory 的 `PairCreated` 事件或 Subgraph 为准，不要依赖某一固定 token 列表。

---

## 7. 报价（Quote）

### 7.1 链上报价

```solidity
function getAmountsOut(uint256 amountIn, address[] path) external view returns (uint256[] amounts);
function getAmountsIn(uint256 amountOut, address[] path) external view returns (uint256[] amounts);
function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) external pure returns (uint256);
function getAmountIn(uint256 amountOut, uint256 reserveIn, uint256 reserveOut) external pure returns (uint256);
```

- `path[0]` 为输入 token，`path[path.length - 1]` 为输出 token，中间为各跳 token。
- 多跳路由由聚合器自行拼接 path，`getAmountsOut` 会逐跳计算。
- 原生 FUSN 在 path 中使用 WFUSN 地址。
- 池子不存在或流动性不足时会 revert，需先查 `getPair` 或 try/catch。

### 7.2 读取 Pair 储备自行计算

```solidity
function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast);
function token0() external view returns (address);
function token1() external view returns (address);
```

Uniswap V2 恒定乘积公式（含 0.3% 手续费）：

```
amountInWithFee = amountIn * 997
amountOut = amountInWithFee * reserveOut / (reserveIn * 1000 + amountInWithFee)
```

### 7.3 报价注意事项

- 链上报价是当前区块瞬时值，上链前应重新校验并设置滑点。
- 大额报价需考虑价格冲击和多跳拆单。
- 不要依赖前端私有接口；聚合器应自行调用链上合约。

---

## 8. Swap 函数完整清单

### 8.1 精确输入（Exact Input）

| 函数 | 场景 |
| --- | --- |
| `swapExactTokensForTokens(amountIn, amountOutMin, path, to, deadline)` | ERC20 → ERC20 |
| `swapExactETHForTokens(amountOutMin, path, to, deadline)` | FUSN → ERC20，`msg.value = amountIn` |
| `swapExactTokensForETH(amountIn, amountOutMin, path, to, deadline)` | ERC20 → FUSN |
| `swapExactTokensForTokensSupportingFeeOnTransferTokens(amountIn, amountOutMin, path, to, deadline)` | 含转账税的 ERC20 → ERC20 |
| `swapExactETHForTokensSupportingFeeOnTransferTokens(amountOutMin, path, to, deadline)` | FUSN → 含税 ERC20 |
| `swapExactTokensForETHSupportingFeeOnTransferTokens(amountIn, amountOutMin, path, to, deadline)` | 含税 ERC20 → FUSN |

### 8.2 精确输出（Exact Output）

| 函数 | 场景 |
| --- | --- |
| `swapTokensForExactTokens(amountOut, amountInMax, path, to, deadline)` | ERC20 → ERC20 |
| `swapTokensForExactETH(amountOut, amountInMax, path, to, deadline)` | ERC20 → FUSN |
| `swapETHForExactTokens(amountOut, path, to, deadline)` | FUSN → ERC20，多余原生币退回 |

### 8.3 参数语义

| 参数 | 含义 |
| --- | --- |
| `amountIn` | 输入数量，最小单位（已乘 `10^decimals`） |
| `amountOutMin` | 最小输出，低于则 revert；建议 `quote * (1 - slippage)` |
| `amountOut` | 期望输出数量（精确输出场景） |
| `amountInMax` | 最大输入，超过则 revert |
| `path` | token 地址数组；首/尾为原生币时填 WFUSN 地址 |
| `to` | 接收地址，必须是实际收款方，不能填 Router |
| `deadline` | Unix 秒时间戳，建议 `block.timestamp + 60 ~ 1200` |

**禁止：** 输入和输出同时为原生 FUSN（path 首尾不能同时是 WFUSN）。

### 8.4 授权与滑点

- ERC20 输入必须先 `approve(Router02, amountIn)`。
- 建议授权前查询 `allowance`，避免重复授权或无限授权。
- 原生 FUSN 输入无需授权，直接发送 `msg.value`。
- 聚合器建议滑点 0.1% ~ 1%，并做最小输出保护。

---

## 9. ethers v5 完整示例

### 9.1 ERC20 → ERC20

```ts
import { Contract, utils } from 'ethers'

const ROUTER = '0x1510747e1A2231f5B0b33804661A2d2602289CF1'
const ROUTER_ABI = [/* 见第 14 节完整 ABI */]
const ERC20_ABI = [/* 见第 14 节最小 ERC20 ABI */]

const router = new Contract(ROUTER, ROUTER_ABI, signer)
const tokenInContract = new Contract(tokenIn, ERC20_ABI, signer)

const amountIn = utils.parseUnits('100', await tokenInContract.decimals())
const path = [tokenIn, tokenOut]

const amounts = await router.getAmountsOut(amountIn, path)
const amountOutMin = amounts[1].mul(995).div(1000) // 0.5% 滑点
const deadline = Math.floor(Date.now() / 1000) + 600

const allowance = await tokenInContract.allowance(owner, ROUTER)
if (allowance.lt(amountIn)) {
  await (await tokenInContract.approve(ROUTER, amountIn)).wait()
}

const tx = await router.swapExactTokensForTokens(
  amountIn,
  amountOutMin,
  path,
  recipient,
  deadline,
)
const receipt = await tx.wait()
```

### 9.2 原生 FUSN → ERC20

```ts
const amountIn = utils.parseEther('10')
const path = [WFUSN, tokenOut]
const amounts = await router.getAmountsOut(amountIn, path)
const amountOutMin = amounts[1].mul(995).div(1000)
const deadline = Math.floor(Date.now() / 1000) + 600

await router.swapExactETHForTokens(amountOutMin, path, recipient, deadline, {
  value: amountIn,
})
```

### 9.3 ERC20 → 原生 FUSN

```ts
const path = [tokenIn, WFUSN]
const amounts = await router.getAmountsOut(amountIn, path)
const amountOutMin = amounts[1].mul(995).div(1000)
const deadline = Math.floor(Date.now() / 1000) + 600

await router.swapExactTokensForETH(amountIn, amountOutMin, path, recipient, deadline)
```

### 9.4 读取报价但不发送交易

```ts
const amounts = await router.getAmountsOut(amountIn, path)
console.log('expected out:', amounts[amounts.length - 1].toString())
```

---

## 10. 手续费机制

| 项目 | 值 |
| --- | --- |
| 每跳总费率 | 0.30% |
| LP 分成 | 0.25% |
| 协议费 | 0.05%（总费的 1/6） |
| 协议费接收 | Factory `feeTo()`，当前 `0xF8f5BB28cDAC067a489d89ea2735A9a040Adf41C` |
| 协议费结算 | Pair 的 `mint` / `burn` 时按 `kLast` 结算，以 LP Token 形式铸造给 `feeTo` |
| 显式收费函数 | **不存在** `collectProtocolFees()` |

说明：

- Swap 时协议费不会单独转账，而是体现在 Pair 的 `kLast` 与储备变化中。
- 协议费不影响单笔 Swap 的输入输出计算，聚合器按 `getAmountsOut` 结果即可。
- `feeTo` 可能由 `feeToSetter` 修改，**不要硬编码**，需要时链上实时读取：

```solidity
function feeTo() external view returns (address);
function feeToSetter() external view returns (address);
```

- 费率结构如未来调整，以链上实际报价为准。

---

## 11. 事件与数据源

### 11.1 关键事件

```solidity
// Factory
event PairCreated(address indexed token0, address indexed token1, address pair, uint256);

// Pair
event Mint(address indexed sender, uint256 amount0, uint256 amount1);
event Burn(address indexed sender, uint256 amount0, uint256 amount1, address indexed to);
event Swap(
    address indexed sender,
    uint256 amount0In,
    uint256 amount1In,
    uint256 amount0Out,
    uint256 amount1Out,
    address indexed to
);
event Sync(uint112 reserve0, uint112 reserve1);
```

监听 `PairCreated` 可增量维护交易对列表；监听 `Swap` / `Sync` 可维护储备和成交量。

### 11.2 Subgraph

```
https://subgraph.fusn.network/subgraphs/name/fusnswap-exchange-v2
```

可查询 Pair、Token、Swap/Mint/Burn 事件、储备、成交量等。

### 11.3 Factory 遍历接口

```solidity
function allPairsLength() external view returns (uint256);
function allPairs(uint256) external view returns (address pair);
function getPair(address tokenA, address tokenB) external view returns (address pair);
```

---

## 12. 常见回滚原因

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| `INSUFFICIENT_OUTPUT_AMOUNT` | 实际输出低于 `amountOutMin` | 提高滑点或重新报价 |
| `INSUFFICIENT_INPUT_AMOUNT` | 实际输入低于要求 | 检查 `amountInMax` / 转账税 |
| `EXPIRED` | `deadline` 已过期 | 使用当前时间 + 缓冲 |
| `INSUFFICIENT_LIQUIDITY` | 池子不存在或储备不足 | 先查 `getPair` / `getReserves` |
| `TRANSFER_FROM_FAILED` | 授权不足或余额不足 | 检查 `allowance` 和 `balanceOf` |
| `UniswapV2Router: INVALID_PATH` | path 不合法或首尾同为原生币 | 修正 path |
| 含税 token 交易失败 | 未使用 `SupportingFeeOnTransferTokens` 版本 | 换用对应函数 |

---

## 13. 对接自测清单

- [ ] `eth_chainId` 返回 `0x20bb`
- [ ] `router.factory()` 返回 `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe`
- [ ] `router.WETH()` 返回 `0x39Da1EdC75798EAB229B7D92593E0a6684645A70`
- [ ] `factory.getPair(WFUSN, USDT)` 返回 `0x9B71A53D43113996dDC499857B6cA08B0636Dee7`
- [ ] CREATE2 离线计算结果与 `getPair` 一致
- [ ] `getAmountsOut` 对 WFUSN/USDT 返回非零且合理
- [ ] ERC20 → ERC20 小额交易成功
- [ ] FUSN → ERC20 小额交易成功
- [ ] ERC20 → FUSN 小额交易成功
- [ ] 提高 `amountOutMin` 后交易按预期 revert
- [ ] 含转账税 token 使用 `SupportingFeeOnTransferTokens` 版本成功
- [ ] 读取 `feeTo()` 与文档当前值一致或已知其变更

---

## 14. 完整 ABI

### 14.1 Router02 完整 ABI

```json
[{"inputs":[],"name":"WETH","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"pure","type":"function"},{"inputs":[{"internalType":"address","name":"tokenA","type":"address"},{"internalType":"address","name":"tokenB","type":"address"},{"internalType":"uint256","name":"amountADesired","type":"uint256"},{"internalType":"uint256","name":"amountBDesired","type":"uint256"},{"internalType":"uint256","name":"amountAMin","type":"uint256"},{"internalType":"uint256","name":"amountBMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"addLiquidity","outputs":[{"internalType":"uint256","name":"amountA","type":"uint256"},{"internalType":"uint256","name":"amountB","type":"uint256"},{"internalType":"uint256","name":"liquidity","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"token","type":"address"},{"internalType":"uint256","name":"amountTokenDesired","type":"uint256"},{"internalType":"uint256","name":"amountTokenMin","type":"uint256"},{"internalType":"uint256","name":"amountETHMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"addLiquidityETH","outputs":[{"internalType":"uint256","name":"amountToken","type":"uint256"},{"internalType":"uint256","name":"amountETH","type":"uint256"},{"internalType":"uint256","name":"liquidity","type":"uint256"}],"stateMutability":"payable","type":"function"},{"inputs":[],"name":"factory","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"pure","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"},{"internalType":"uint256","name":"reserveIn","type":"uint256"},{"internalType":"uint256","name":"reserveOut","type":"uint256"}],"name":"getAmountIn","outputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"}],"stateMutability":"pure","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"uint256","name":"reserveIn","type":"uint256"},{"internalType":"uint256","name":"reserveOut","type":"uint256"}],"name":"getAmountOut","outputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"}],"stateMutability":"pure","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"}],"name":"getAmountsIn","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"}],"name":"getAmountsOut","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountA","type":"uint256"},{"internalType":"uint256","name":"reserveA","type":"uint256"},{"internalType":"uint256","name":"reserveB","type":"uint256"}],"name":"quote","outputs":[{"internalType":"uint256","name":"amountB","type":"uint256"}],"stateMutability":"pure","type":"function"},{"inputs":[{"internalType":"address","name":"tokenA","type":"address"},{"internalType":"address","name":"tokenB","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountAMin","type":"uint256"},{"internalType":"uint256","name":"amountBMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"removeLiquidity","outputs":[{"internalType":"uint256","name":"amountA","type":"uint256"},{"internalType":"uint256","name":"amountB","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"token","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountTokenMin","type":"uint256"},{"internalType":"uint256","name":"amountETHMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"removeLiquidityETH","outputs":[{"internalType":"uint256","name":"amountToken","type":"uint256"},{"internalType":"uint256","name":"amountETH","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"token","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountTokenMin","type":"uint256"},{"internalType":"uint256","name":"amountETHMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"removeLiquidityETHSupportingFeeOnTransferTokens","outputs":[{"internalType":"uint256","name":"amountETH","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"token","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountTokenMin","type":"uint256"},{"internalType":"uint256","name":"amountETHMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"},{"internalType":"bool","name":"approveMax","type":"bool"},{"internalType":"uint8","name":"v","type":"uint8"},{"internalType":"bytes32","name":"r","type":"bytes32"},{"internalType":"bytes32","name":"s","type":"bytes32"}],"name":"removeLiquidityETHWithPermit","outputs":[{"internalType":"uint256","name":"amountToken","type":"uint256"},{"internalType":"uint256","name":"amountETH","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"token","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountTokenMin","type":"uint256"},{"internalType":"uint256","name":"amountETHMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"},{"internalType":"bool","name":"approveMax","type":"bool"},{"internalType":"uint8","name":"v","type":"uint8"},{"internalType":"bytes32","name":"r","type":"bytes32"},{"internalType":"bytes32","name":"s","type":"bytes32"}],"name":"removeLiquidityETHWithPermitSupportingFeeOnTransferTokens","outputs":[{"internalType":"uint256","name":"amountETH","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"tokenA","type":"address"},{"internalType":"address","name":"tokenB","type":"address"},{"internalType":"uint256","name":"liquidity","type":"uint256"},{"internalType":"uint256","name":"amountAMin","type":"uint256"},{"internalType":"uint256","name":"amountBMin","type":"uint256"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"},{"internalType":"bool","name":"approveMax","type":"bool"},{"internalType":"uint8","name":"v","type":"uint8"},{"internalType":"bytes32","name":"r","type":"bytes32"},{"internalType":"bytes32","name":"s","type":"bytes32"}],"name":"removeLiquidityWithPermit","outputs":[{"internalType":"uint256","name":"amountA","type":"uint256"},{"internalType":"uint256","name":"amountB","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapETHForExactTokens","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"payable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactETHForTokens","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"payable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactETHForTokensSupportingFeeOnTransferTokens","outputs":[],"stateMutability":"payable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactTokensForETH","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactTokensForETHSupportingFeeOnTransferTokens","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactTokensForTokens","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountIn","type":"uint256"},{"internalType":"uint256","name":"amountOutMin","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapExactTokensForTokensSupportingFeeOnTransferTokens","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"},{"internalType":"uint256","name":"amountInMax","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapTokensForExactETH","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"amountOut","type":"uint256"},{"internalType":"uint256","name":"amountInMax","type":"uint256"},{"internalType":"address[]","name":"path","type":"address[]"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"deadline","type":"uint256"}],"name":"swapTokensForExactTokens","outputs":[{"internalType":"uint256[]","name":"amounts","type":"uint256[]"}],"stateMutability":"nonpayable","type":"function"}]
```

### 14.2 Factory 最小 ABI

```json
[{"inputs":[{"internalType":"address","name":"tokenA","type":"address"},{"internalType":"address","name":"tokenB","type":"address"}],"name":"getPair","outputs":[{"internalType":"address","name":"pair","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"uint256","name":"","type":"uint256"}],"name":"allPairs","outputs":[{"internalType":"address","name":"pair","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"allPairsLength","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"tokenA","type":"address"},{"internalType":"address","name":"tokenB","type":"address"}],"name":"createPair","outputs":[{"internalType":"address","name":"pair","type":"address"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[],"name":"feeTo","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"feeToSetter","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"token0","type":"address"},{"indexed":true,"internalType":"address","name":"token1","type":"address"},{"indexed":false,"internalType":"address","name":"pair","type":"address"},{"indexed":false,"internalType":"uint256","name":"","type":"uint256"}],"name":"PairCreated","type":"event"}]
```

### 14.3 Pair 最小 ABI

```json
[{"inputs":[],"name":"token0","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"token1","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"getReserves","outputs":[{"internalType":"uint112","name":"reserve0","type":"uint112"},{"internalType":"uint112","name":"reserve1","type":"uint112"},{"internalType":"uint32","name":"blockTimestampLast","type":"uint32"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"kLast","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"totalSupply","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"sync","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"to","type":"address"}],"name":"skim","outputs":[],"stateMutability":"nonpayable","type":"function"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"sender","type":"address"},{"indexed":false,"internalType":"uint256","name":"amount0In","type":"uint256"},{"indexed":false,"internalType":"uint256","name":"amount1In","type":"uint256"},{"indexed":false,"internalType":"uint256","name":"amount0Out","type":"uint256"},{"indexed":false,"internalType":"uint256","name":"amount1Out","type":"uint256"},{"indexed":true,"internalType":"address","name":"to","type":"address"}],"name":"Swap","type":"event"},{"anonymous":false,"inputs":[{"indexed":false,"internalType":"uint112","name":"reserve0","type":"uint112"},{"indexed":false,"internalType":"uint112","name":"reserve1","type":"uint112"}],"name":"Sync","type":"event"}]
```

### 14.4 ERC20 最小 ABI

```json
[{"inputs":[],"name":"name","outputs":[{"internalType":"string","name":"","type":"string"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"symbol","outputs":[{"internalType":"string","name":"","type":"string"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"decimals","outputs":[{"internalType":"uint8","name":"","type":"uint8"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"account","type":"address"}],"name":"balanceOf","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"owner","type":"address"},{"internalType":"address","name":"spender","type":"address"}],"name":"allowance","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"spender","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"approve","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"transfer","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"address","name":"from","type":"address"},{"internalType":"address","name":"to","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"transferFrom","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"}]
```

---

## 15. 版本与变更通知

| 版本 | 日期 | 变更 |
| --- | --- | --- |
| v1.0 | 2026-06 | 首版，自包含交付 |

以下内容如发生变更，FUSN 会通过对接人通知接收方，请以最新文档为准：

- Router02 / Factory / WFUSN 地址
- Pair Init Code Hash
- `feeTo` / 手续费率
- RPC 与 Subgraph 地址

> 本文档不依赖任何外部文档或仓库链接，可直接作为独立文件交付第三方。
