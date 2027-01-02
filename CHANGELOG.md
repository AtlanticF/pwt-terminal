# Changelog

## [1.12.2](https://github.com/AtlanticF/pwt-terminal/compare/v1.12.1...v1.12.2) (2027-01-01)


### Bug Fixes

* **server:** keep one local engine and reject duplicate ledger ids ([#31](https://github.com/AtlanticF/pwt-terminal/issues/31)) ([f347c75](https://github.com/AtlanticF/pwt-terminal/commit/f347c75325ecc7ab8f1959078c8ade9c6727019e))

## [1.12.1](https://github.com/AtlanticF/pwt-terminal/compare/v1.12.0...v1.12.1) (2026-12-29)


### Bug Fixes

* **agent:** shorten the account-inference prompt to a few-shot English task ([#28](https://github.com/AtlanticF/pwt-terminal/issues/28)) ([b61c6ca](https://github.com/AtlanticF/pwt-terminal/commit/b61c6cab20a0b5f20c2e13143a18083369944d82))
* **server:** prevent lost ledger writes and keep daily backups ([#30](https://github.com/AtlanticF/pwt-terminal/issues/30)) ([40e5e45](https://github.com/AtlanticF/pwt-terminal/commit/40e5e450f0f87a52deb973695108c415ede00cab))

## [1.12.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.11.0...v1.12.0) (2026-12-26)


### Features

* **ui:** expand the first-run tour into six page-aware steps ([#26](https://github.com/AtlanticF/pwt-terminal/issues/26)) ([ee1ee61](https://github.com/AtlanticF/pwt-terminal/commit/ee1ee61a449e45d36e31340b5538c34fe1bd9219))

## [1.11.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.10.0...v1.11.0) (2026-12-25)


### Features

* **ledger:** infer cash-flow accounts only through the local agent ([#24](https://github.com/AtlanticF/pwt-terminal/issues/24)) ([09eb389](https://github.com/AtlanticF/pwt-terminal/commit/09eb38921d0f51afa17b1f61c230be4846dbc258))

## [1.10.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.9.0...v1.10.0) (2026-12-24)


### Features

* **ledger:** preview note-based account tags before writing ([#22](https://github.com/AtlanticF/pwt-terminal/issues/22)) ([a3b55ef](https://github.com/AtlanticF/pwt-terminal/commit/a3b55ef39947930cbae5cc201df3664faaa06aa5))

## [1.9.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.8.0...v1.9.0) (2026-12-21)


### Features

* **ledger:** optionally tag cash flows with funding accounts ([#20](https://github.com/AtlanticF/pwt-terminal/issues/20)) ([60fbac9](https://github.com/AtlanticF/pwt-terminal/commit/60fbac92568c0635dcff06c126ddd8aa8add14ff))

## [1.8.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.7.0...v1.8.0) (2026-12-19)


### Features

* **ui:** localize date picker and add Today shortcut ([#19](https://github.com/AtlanticF/pwt-terminal/issues/19)) ([2264980](https://github.com/AtlanticF/pwt-terminal/commit/22649804ab2d249d5f3e5db6d1c94b0f9f5b3d4f))


### Bug Fixes

* **risk:** use canonical level keys so English locale cannot crash ([5dfdf50](https://github.com/AtlanticF/pwt-terminal/commit/5dfdf501b9b957f0971971b3ae8175349b2d6dd4))
* **risk:** use canonical level keys so English locale cannot crash ([134f62c](https://github.com/AtlanticF/pwt-terminal/commit/134f62cf2fbe82c62aa5760ed329585858b981ba))

## [1.7.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.6.0...v1.7.0) (2026-12-17)


### Features

* **overview:** hide hero amounts by default with eye toggle ([085d1fa](https://github.com/AtlanticF/pwt-terminal/commit/085d1fa257672f7da76aaaeb4fd44d2639d08bc3))
* **overview:** hide hero amounts by default with eye toggle ([aed576e](https://github.com/AtlanticF/pwt-terminal/commit/aed576ea20d7fa08653f8e418d4374dcc10542cc))
* **ui:** improve cloud-to-local engine connection UX ([71504bb](https://github.com/AtlanticF/pwt-terminal/commit/71504bb8a779e21839f6b1f392c4aca6b486df9d))
* **ui:** 云端与本机引擎连接体验优化 ([1970334](https://github.com/AtlanticF/pwt-terminal/commit/1970334be295ac42cff1d8c2c9a10726fecb8339))

## [1.6.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.5.0...v1.6.0) (2026-12-09)


### Features

* **agent:** Agent 接入条 UX 与复制修复 ([74b0a14](https://github.com/AtlanticF/pwt-terminal/commit/74b0a14e7268076ba8937bb5f9e728c3d71daa12))
* **agent:** polish onboard bar pulse, scroll fade, and dismiss flow ([63e8bef](https://github.com/AtlanticF/pwt-terminal/commit/63e8befaa6d01e6f1105b646ea16fda7dc8cf52a))


### Bug Fixes

* **agent:** hide bottom chip while copy panel is open ([f98f2be](https://github.com/AtlanticF/pwt-terminal/commit/f98f2be632ad954da7ae25d6939119c83cd36b98))
* **agent:** reliable copy, center modal from header, drop panel close X ([8ae7e86](https://github.com/AtlanticF/pwt-terminal/commit/8ae7e86c10b084bedd2032b1d499cf517bd9bddd))

## [1.5.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.4.0...v1.5.0) (2026-12-09)


### Features

* **agent:** add get-started playbook and onboard Agent pill ([7949c08](https://github.com/AtlanticF/pwt-terminal/commit/7949c08a14ebfbc451b07f0844bc930ceb6e55a8))


### Bug Fixes

* **ui:** restore three-step overlay onboarding tour ([46eaff5](https://github.com/AtlanticF/pwt-terminal/commit/46eaff5d406792802214bed22f1b002dd1947d61))
* **ui:** 恢复三步浮层引导 ([de1ff34](https://github.com/AtlanticF/pwt-terminal/commit/de1ff34920dcb61c98dd1c1d67422782f1a382e2))

## [1.4.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.3.0...v1.4.0) (2026-12-09)


### Features

* **cli:** add version and update subcommands ([64df536](https://github.com/AtlanticF/pwt-terminal/commit/64df536fdc73a7d1a2dea1c9564dbb2559ee7fd4))
* **cli:** pwt-terminal version 与 update ([b1d51f3](https://github.com/AtlanticF/pwt-terminal/commit/b1d51f3cbfa655eeb4223a6887367726349d1b55))

## [1.3.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.2.0...v1.3.0) (2026-12-09)


### Features

* **i18n:** default locale from browser and translate boot loading ([d70db68](https://github.com/AtlanticF/pwt-terminal/commit/d70db68f654e8aae4b993d366715623e866ed410))

## [1.2.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.1.0...v1.2.0) (2026-12-09)


### Features

* **ui:** replace welcome land page with three-step overlay tour ([a873295](https://github.com/AtlanticF/pwt-terminal/commit/a8732953871fb01f3eb626d9fb42c02605d4b121))
* **ui:** 三步浮层新手引导 ([58a1c40](https://github.com/AtlanticF/pwt-terminal/commit/58a1c40e4314a5a060f4036ec5bb2d53f762b289))

## [1.1.0](https://github.com/AtlanticF/pwt-terminal/compare/v1.0.0...v1.1.0) (2026-12-09)


### Features

* **ui:** 左下角菜单增加展开与 hover 动画 ([d1839fb](https://github.com/AtlanticF/pwt-terminal/commit/d1839fbb328229155fcc49188a6f9ec16f80fb84))

## 1.0.0 (2026-12-09)


### Features

* **arch:** 云端静态 UI 与本地数据引擎分离，支持 PNA 直连与离线单包 ([d7fb6e3](https://github.com/AtlanticF/pwt-terminal/commit/d7fb6e334e25b76b8147ddbc275a30d528901d7f))
* **cashflow:** 实现账单拆分功能并同步 API 文档 ([97b5326](https://github.com/AtlanticF/pwt-terminal/commit/97b5326e10e037ed668a24882fae6e88770f7f5e))
* **family:** 家庭债务档案通用化并将风险提示改为标题 icon ([9b7552c](https://github.com/AtlanticF/pwt-terminal/commit/9b7552c8e1032f1990bcede4084d6eaadaa73f7e))
* **ui:** 重设计浅色弹窗配色、风险警示 icon 化、AI 配置分步向导 ([7d26c3a](https://github.com/AtlanticF/pwt-terminal/commit/7d26c3a1edef2a920b1ab4d391b01d85a756c2df))
* 中英双语与本地连接体验优化（loading 启动动画、数据目录提示） ([30a8ee3](https://github.com/AtlanticF/pwt-terminal/commit/30a8ee390a2d7f1c61fd65a7bc4c18a0ed3d4c52))


### Bug Fixes

* **onboarding:** 修正上手进度与欢迎页的文字/背景色 Token 映射 ([0abc69b](https://github.com/AtlanticF/pwt-terminal/commit/0abc69b20479aca3b746d4ee6293d90de53b994b))
* **ui:** 资产账户 hover 的 + 按钮改为紧贴文字右侧 ([567a56a](https://github.com/AtlanticF/pwt-terminal/commit/567a56adccbc6b5faa957127dc3d9ea1e5c4d61c))
* **ui:** 风险警示 icon 紧贴标题文字右侧 ([79395e0](https://github.com/AtlanticF/pwt-terminal/commit/79395e00a0fb57d3712633a87d36a1dbd9dab4f1))
