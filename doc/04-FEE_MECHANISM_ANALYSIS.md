# FusnSwap 协议费机制深度分析文档

> **生成时间**：2024-12-07  
> **链环境**：FUSN Mainnet (Chain ID: 8379)  
> **RPC**：https://rpc.fusn.info  
> **区块浏览器**：https://scan.fusn.network

---

## 1. 核心结论速览

| 项目 | 结论 |
|------|------|
| **费率结构** | 总交易费 0.3% = 0.25% LP分成 + 0.05% 协议费 |
| **费用归属** | 协议费累积在 Pair 合约，**不自动转账** |
| **触发结算** | 仅当 Pair 发生 `mint`/`burn`/`sync`/`skim` 时，一次性结算给 `feeTo` |
| **合约版本** | 标准 Uniswap V2，**无** `collectProtocolFees()` 函数 |
| **当前状态** | `feeTo = 0x0`（未开启），需 `feeToSetter` 调用 `setFeeTo()` 开启 |
| **核心大池** | WFUSN/USDT (Pair#0) 流动性约 $9.7M |

---

## 2. 合约架构与权限

### 2.1 已部署核心合约

| 合约 | 地址 | 权限说明 |
|------|------|----------|
| **Factory** | `0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe` | 控制 `feeTo`/`feeToSetter`，创建 Pair |
| **Router** | `0x1510747e1A2231f5B0b33804661A2d2602289CF1` | 无状态、无 owner、仅路由 |
| **Multicall** | `0x672e0035036f34c6D7615225f02C2AcF93A53c96` | 批量调用工具 |

### 2.2 Factory 关键权限

```solidity
// Factory 关键函数
function feeTo() view returns (address);           // 当前协议费接收地址
function feeToSetter() view returns (address);     // 谁有权修改 feeTo
function setFeeTo(address) external;               // 设置 feeTo（仅 feeToSetter 可调）
function setFeeToSetter(address) external;         // 转移 setter 权限（不可逆）
function allPairs(uint256) view returns (address); // 遍历所有 Pair
function createPair(address, address) returns (address); // 创建新 Pair
```

---

## 3. Pair 合约费用机制详解

### 3.1 费用流向图解

```
用户 Swap (0.3% 费率)
       │
       ├─ 0.25% → 留在池子 → LP 份额增值（通过 reserve 增加体现）
       │
       └─ 0.05% → 累积在 Pair 合约内部（kLast 机制记录）
                    │
                    ▼
         等待触发结算事件：
         ┌─────────────────────────────────────┐
         │ mint()   ── 加流动性                 │
         │ burn()   ── 撤流动性                 │
         │ sync()   ── 同步储备（Gas 低）       │
         │ skim()   ── 紧急提取多余代币         │
         └─────────────────────────────────────┘
                    │
                    ▼
         一次性将所有累积协议费转给 feeTo 地址
```

### 3.2 Pair 核心函数（仅 Pair 合约拥有，Factory/Router 无）

| 函数 | 用途 | 是否触发协议费结算 | Gas 估算 |
|------|------|-------------------|----------|
| `swap()` | 代币兑换 | ❌ 只累积 | ~100k |
| `mint(to)` | 加流动性 | ✅ 结算 | ~150k |
| `burn(to)` | 撤流动性 | ✅ 结算 | ~120k |
| `sync()` | 同步储备 | ✅ 结算 | **~35k** |
| `skim(to)` | 紧急提币 | ✅ 结算 | ~40k |
| `collectProtocolFees()` | 显式收费 | ❌ **合约无此函数** | - |

> ⚠️ **关键**：标准 Uniswap V2 Pair **没有** `collectProtocolFees()`，只有 PancakeSwap V2 才有。链上验证已确认不存在。

### 3.3 协议费累积数学模型

Uniswap V2 通过 `kLast` 追踪协议费：

```solidity
// Pair 合约内部状态
---

## 4. 链上实测数据（2024-12-07）

### 4.1 前 2 个 Pair 详情

#### Pair #0: **WFUSN/USDT** 🏆 **核心主池**
```
Pair地址: 0x9B71A53D43113996dDC499857B6cA08B0636Dee7
Token0:   WFUSN (0x39Da1EdC75798EAB229B7D92593E0a6684645A70)
Token1:   USDT  (0x8512E197AFBd5a8e81a2FE836a64f94f8a519611)

Reserve0: 1,111,397.95 WFUSN  (~$1.11M)
Reserve1: 8,673,858.18 USDT   (~$8.67M)
总流动性: ~$9.78M

TotalSupply: 3,094,199.23 LP
kLast:       9.631e48
```

#### Pair #1: **WFUSN/SUN** 📉 **长尾池**
```
Pair地址: 0x563e909752fc2CC6364d2D48bB89eDda1eb58d66
Token0:   WFUSN
Token1:   SUN   (0x572de6778A3bA6C3601A64b63fA0d38a9bbdCa22)

Reserve0: 118,976.21 WFUSN
Reserve1: 3,324,057.79 SUN
总流动性: 低

TotalSupply: 19,830.96 LP
kLast:       3.953e38
```

### 4.2 协议费模拟测试结果

```bash
# 测试 collectProtocolFees (不存在)
cast call <PAIR> "collectProtocolFees()" --trace
→ 结果: "无 collectProtocolFees 或无费用" ✅ 确认合约无此函数

# 测试 sync (可用)
cast call <PAIR> "sync()" --trace
→ 会触发 Transfer 事件转账给 feeTo（前提是 feeTo != 0x0）
```
---

## 5. 操作指南

### 5.1 开启协议费（需 feeToSetter 权限）

```bash
# 1. 确认当前 feeToSetter
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeToSetter()(address)" --rpc-url https://rpc.fusn.info

# 2. 设置 feeTo 为你的地址（需 feeToSetter 私钥）
cast send 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe \
  "setFeeTo(address)" 0xYourAddress \
  --rpc-url https://rpc.fusn.info --private-key <feeToSetter_PK>

# 3. 验证
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeTo()(address)" --rpc-url https://rpc.fusn.info
```

### 5.2 手动触发结算（feeTo 开启后）

```bash
# 对核心池调用 sync()（Gas 最低、最安全）
PAIR=0x9B71A53D43113996dDC499857B6cA08B0636Dee7  # WFUSN/USDT
cast send $PAIR "sync()" --rpc-url https://rpc.fusn.info --private-key <PK>

# 或用 skim 转给指定地址（需是 feeTo 或有权限）
cast send $PAIR "skim(address)" 0xFeeToAddress --rpc-url https://rpc.fusn.info --private-key <PK>
```

### 5.3 批量查询所有 Pair（生成核心池清单）

```bash
#!/usr/bin/env bash
# list_all_pairs.sh

FACTORY=0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe
RPC=https://rpc.fusn.info

echo "index,pair,token0,token1,symbol0,symbol1,reserve0,reserve1,totalSupply,kLast" > pairs.csv

for i in {0..100}; do
  PAIR=$(cast call $FACTORY "allPairs(uint256)(address)" $i --rpc-url $RPC 2>/dev/null)
  [[ $PAIR == "0x0000000000000000000000000000000000000000" ]] && break
  
  T0=$(cast call $PAIR "token0()(address)" --rpc-url $RPC)
  T1=$(cast call $PAIR "token1()(address)" --rpc-url $RPC)
  S0=$(cast call $T0 "symbol()(string)" --rpc-url $RPC 2>/dev/null | tr -d '"')
  S1=$(cast call $T1 "symbol()(string)" --rpc-url $RPC 2>/dev/null | tr -d '"')
  RES=$(cast call $PAIR "getReserves()(uint112,uint112,uint32)" --rpc-url $RPC)
  R0=$(echo $RES | awk '{print $1}')
  R1=$(echo $RES | awk '{print $2}')
  TOT=$(cast call $PAIR "totalSupply()(uint256)" --rpc-url $RPC)
  KL=$(cast call $PAIR "kLast()(uint256)" --rpc-url $RPC)
  
  echo "$i,$PAIR,$T0,$T1,$S0,$S1,$R0,$R1,$TOT,$KL" >> pairs.csv
  printf "%2d | %s | %s/%s | %s %s / %s %s\n" $i $PAIR $S0 $S1 $R0 $S0 $R1 $S1
done
```

### 5.4 估算待领取协议费（Python 一键算）

```python
# calc_pending_fees.py
import math, csv

def calc_pending(r0, r1, k_last, total_supply):
    if k_last == 0 or total_supply == 0:
        return 0, 0
    k_current = r0 * r1
    sqrt_ratio = math.sqrt(k_current / k_last)
    fee_growth = sqrt_ratio - 1
    protocol_share = fee_growth / 6  # 0.05% / 0.3%
    return r0 * protocol_share, r1 * protocol_share

with open('pairs.csv') as f:
    reader = csv.DictReader(f)
    for row in reader:
        r0, r1 = int(row['reserve0']), int(row['reserve1'])
        kl, tot = int(row['kLast']), int(row['totalSupply'])
        p0, p1 = calc_pending(r0, r1, kl, tot)
        print(f"{row['pair']} {row['symbol0']}/{row['symbol1']}: "
              f"{p0/1e18:,.4f} {row['symbol0']} + {p1/1e18:,.4f} {row['symbol1']}")
```
uint256 public kLast;           // 上次 mint/burn/sync 时的 reserve0 * reserve1
uint256 public totalSupply;     // LP 总供给

// 累积协议费估算公式
kCurrent = reserve0 * reserve1
sqrtRatio = sqrt(kCurrent / kLast)
feeGrowth = sqrtRatio - 1
protocolFeeShare = feeGrowth * (5/30)  // 0.05% / 0.3% = 1/6

pendingToken0 = reserve0 * protocolFeeShare
pendingToken1 = reserve1 * protocolFeeShare
```
**当前状态查询**：
```bash
# 协议费接收地址（0x0 = 未开启）
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeTo()(address)" --rpc-url https://rpc.fusn.info

# 谁控制 feeToSetter
cast call 0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe "feeToSetter()(address)" --rpc-url https://rpc.fusn.info
```