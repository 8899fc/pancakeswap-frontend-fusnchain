# 🔍 FusnSwap 合约查询命令

> 使用 `cast`（Foundry）| 安装：`curl -L https://foundry.paradigm.xyz | bash && foundryup`

---

## 环境变量

```bash
export RPC=https://rpc.fusn.info
export FACTORY=0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe
export ROUTER=0x1510747e1A2231f5B0b33804661A2d2602289CF1
```

---

## Factory — 唯一需要查的

```bash
# 协议费接收地址（0x0 = 未开启）
cast call $FACTORY "feeTo()(address)" --rpc-url $RPC

# feeToSetter 在谁手里
cast call $FACTORY "feeToSetter()(address)" --rpc-url $RPC

# 总交易对数量
cast call $FACTORY "allPairsLength()(uint256)" --rpc-url $RPC
```

结果：`feeToSetter` = `0x6f3988232657D4f93DdF262b7CC0Dbfc1Ab55190`（EOA，私钥即权限）

---

## Router

```bash
cast call $ROUTER "factory()(address)" --rpc-url $RPC
```

> ✅ 无 owner。

---

## 验证是否是合约

```bash
# EOA 返回 0x，合约返回字节码
cast code 0x6f3988232657D4f93DdF262b7CC0Dbfc1Ab55190 --rpc-url $RPC
```

---

## 一键脚本

```bash
#!/bin/bash
RPC=https://rpc.fusn.info
F=0x750ddB18cEF9fFc5fe12980c585db25FbC08dDBe
R=0x1510747e1A2231f5B0b33804661A2d2602289CF1

echo "Factory feeTo:       $(cast call $F 'feeTo()(address)' --rpc-url $RPC)"
echo "Factory feeToSetter: $(cast call $F 'feeToSetter()(address)' --rpc-url $RPC)"
echo "Router factory:      $(cast call $R 'factory()(address)' --rpc-url $RPC)"
```
