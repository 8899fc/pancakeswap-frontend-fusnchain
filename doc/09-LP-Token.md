# 📦 LP Token / Pair 合约地址生成机制

> 解释 FUSN 链上 Swap 交易对（Pair）合约地址是如何通过 CREATE2 确定性生成的，以及 LP Token 的含义。

---

## 一、什么是 LP Token

当你向 WETH/USDT 等交易对添加流动性时，Factory 合约会部署一个 **Pair 合约**，这个合约本身也是一个 **ERC20 代币**，即 **LP Token（Liquidity Provider Token）**。

| 属性      | 说明                                                 |
| --------- | ---------------------------------------------------- |
| 作用      | 流动性份额凭证。持有 LP Token = 按比例拥有池中储备   |
| 合约类型  | Pair 合约 ≈ 交易池 + ERC20 代币（一体两面）          |
| 铸造      | 添加流动性时按比例铸造 LP Token                      |
| 销毁      | 移除流动性时销毁 LP Token，取回底层代币 + 累积手续费 |
| 名称/符号 | FUSN 链上名为 `LP Token`，符号 `Cake-LP`，精度 18    |

---

## 二、地址生成：CREATE2 确定性计算

Pair 合约地址不是随机的，而是通过 **EVM CREATE2 操作码** 确定性计算出来的。只要 Factory 地址和两个 Token 地址不变，任何人、任何时候计算出的 Pair 地址都完全相同。

### 计算公式

```js
pairAddress = CREATE2(
    deployer  = Factory 合约地址,
    salt      = keccak256(abi.encodePacked(token0, token1)),
    init_code = keccak256(Pair 合约 creation bytecode)
)
```

### 三个关键参数

| 参数          | 说明                                                                   |
| ------------- | ---------------------------------------------------------------------- |
| **deployer**  | Factory 合约（FUSN 上为 `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe`） |
| **salt**      | 两个 Token 地址**按地址大小排序**后拼接，取 keccak256                  |
| **init_code** | Pair 合约的 creation bytecode 哈希（init code hash）                   |

### FUSN 链（ChainId 8379）的具体值

| 参数           | 值                                                                   |
| -------------- | -------------------------------------------------------------------- |
| Factory 地址   | `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe`                         |
| Init Code Hash | `0x6f82a825d9ef3dda734980dc490e2dd61514a0809a3c249cf92118a80d1ca977` |
| Router 地址    | `0x1510747e1A2231f5B0b33804661A2d2602289CF1`                         |
| Multicall 地址 | `0x672e0035036f34c6D7615225f02C2AcF93A53c96`                         |

### FUSN 测试网（ChainId 725700）的具体值

| 参数           | 值                                                                   |
| -------------- | -------------------------------------------------------------------- |
| Factory 地址   | `0x4377421f58B824C9D56CE773d8dde111590db87b`                         |
| Init Code Hash | `0xdf5f44cb87ffe0249e927229179c1c81d0ea3de41a436c531cacddd921368d0b` |

---

## 三、代码实现

### 3.1 SDK 中的地址计算

代码位置：`packages/swap-sdk/src/entities/pair.ts`

```typescript
export const computePairAddress = ({
  factoryAddress,
  tokenA,
  tokenB,
}: {
  factoryAddress: string
  tokenA: ERC20Token
  tokenB: ERC20Token
}): string => {
  // Token 按地址排序（确保 salt 唯一确定）
  const [token0, token1] = tokenA.sortsBefore(tokenB) ? [tokenA, tokenB] : [tokenB, tokenA]

  return getCreate2Address(
    factoryAddress,
    keccak256(['bytes'], [pack(['address', 'address'], [token0.address, token1.address])]),
    INIT_CODE_HASH_MAP[token0.chainId],
  )
}
```

### 3.2 Pair 类中的 LP Token 构建

```typescript
export class Pair {
  public readonly liquidityToken: ERC20Token

  public constructor(amountA, amountB) {
    this.liquidityToken = new ERC20Token(
      chainId, // 8379 (FUSN)
      Pair.getAddress(token0, token1), // CREATE2 计算出的 Pair 地址
      18, // decimals
      'Cake-LP', // symbol
      'LP Token', // name (FUSN 链专用)
    )
  }
}
```

### 3.3 前端工具函数

代码位置：`apps/web/src/utils/getLpAddress.ts`

```typescript
const getLpAddress = memoize(
  (token1, token2, chainId) => {
    return Pair.getAddress(token1AsTokenInstance, token2AsTokenInstance)
  },
  (token1, token2, chainId) => `${token1?.address}#${token2?.address}#${chainId}`,
)
```

---

## 四、CREATE2 的特性与意义

| 特性             | 说明                                                                 |
| ---------------- | -------------------------------------------------------------------- |
| **确定性**       | 相同输入始终得到相同地址，任何人在链下都能预计算                     |
| **防碰撞**       | 不同 Token pair 必然产生不同地址（salt 不同）                        |
| **无需链上查询** | 前端和 Subgraph 可以在不调用合约的情况下直接算出 Pair 地址           |
| **先到先得**     | 第一个添加流动性的人触发 Factory.deploy()，之后的人直接复用已有 Pair |

---

## 五、在 Subgraph 中的使用

Subgraph（`subgraphs/exchange-v2/mappings/pricing.ts`）中使用 Pair 地址来：

1. **读取储备量**：通过 Pair 地址调用 `getReserves()` 获取池中两个 Token 的数量
2. **计算价格**：基于储备量比例推导代币的 USD 价格（如通过 WETH/USDT Pair 作为基准定价池）
3. **索引交易数据**：以 Pair 地址为主键记录每笔 Swap、Mint、Burn 事件

```typescript
// Subgraph 中 pricing 的典型用法（伪代码示意）
let pair = Pair.bind(Address.fromString('0x9B71A53D43113996dDC499857B6cA08B0636Dee7'))
let reserves = pair.getReserves()
let wethPriceInUSDT = reserves.value1 / reserves.value0
```

---

## 六、示例：WETH/USDT Pair

以 FUSN 链上 WETH/USDT 交易对为例：

| 项目          | 值                                           |
| ------------- | -------------------------------------------- |
| Token0 (WETH) | `0x...`（地址小于 USDT，排在前面）           |
| Token1 (USDT) | `0x8512e197aFbd5A8E81A2Fe836A64F94F8A519611` |
| Pair 地址     | `0x9B71A53D43113996dDC499857B6cA08B0636Dee7` |
| LP Token 名   | `LP Token`                                   |
| LP Token 符   | `Cake-LP`                                    |

---

## 七、相关代码文件

| 文件                                                  | 内容                         |
| ----------------------------------------------------- | ---------------------------- |
| `packages/swap-sdk/src/constants.ts`                  | Factory 地址、Init Code Hash |
| `packages/swap-sdk/src/entities/pair.ts`              | computePairAddress、Pair 类  |
| `apps/web/src/utils/getLpAddress.ts`                  | 前端 LP 地址计算工具函数     |
| `apps/web/src/views/Swap/components/RouterViewer.tsx` | Swap 路由中展示 Pair 信息    |
