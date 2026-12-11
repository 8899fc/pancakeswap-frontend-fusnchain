# 🥞 Pancake Frontend
deco31416

<p align="center">
  <a href="https://pancakeswap.finance">
      <img src="https://pancakeswap.finance/logo.png" height="128">
  </a>
</p>

This project contains the main features of the pancake application.

If you want to contribute, please refer to the [contributing guidelines](./CONTRIBUTING.md) of this project.

For recent changes and updates, see the [CHANGELOG](./CHANGELOG.md).

## Documentation

- [Documentation Index](doc/01-FUSN-Docs-Index.md) - 文档索引
- [Info](doc/13-Info.md)
- [Cypress tests](doc/14-Cypress.md)
- [Customization Guide](doc/03-Customization-Guide.md) - Logo替换、页面重定向等自定义功能
- [Deployment Guide](doc/02-Deployment-Guide.md) - 生产环境部署指南
- [Swap Aggregator Integration](doc/18-Swap-Aggregator-Integration.md) - 第三方 Swap 聚合对接文档

> Install dependencies using **yarn**

## `apps/web`
<details>
<summary>
How to start
</summary>

```sh
yarn
```

start the development server
```sh
yarn dev
```

build with production mode
```sh
yarn build

# start the application after build
yarn start
```
</details>

<!-- ## `apps/aptos`
<details>
<summary>
How to start
</summary>

```sh
yarn dev:aptos
```
```sh
yarn turbo run build --filter=aptos-web
```
</details> -->


## Packages

| Package                                                       | Description                                                                                                            |
|---------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------|
| [sdk](/packages/swap-sdk)                                     | An SDK for building applications on top of Pancakeswap                                                                 |
<!-- | [aptos-swap-sdk](/packages/aptos-swap-sdk)                    | Aptos version of Swap SDK                                                                                              | -->
| [swap-sdk-core](/packages/swap-sdk-core)                      | Swap SDK Shared code                                                                                                   |
| [wagmi](/packages/wagmi)                                      | Extension for [wagmi](https://github.com/wagmi-dev/wagmi), including bsc chain and binance wallet connector            |
<!-- | [awgmi](/packages/awgmi)                                      | connect to Aptos with similar wagmi React hooks.                                                                       | -->

