# Property Management Harness

**不動産PMハーネス設計 v0.2**

不動産管理業務を支援する、AIエージェント基盤の設計・開発プロジェクトです。

借主からの問い合わせ受付、内容分析、対応案の作成、担当者・オーナーによる承認、業者への依頼、対応完了までの業務フローを、AIエージェントと人間の協働によって支援することを目指します。

本プロジェクトでは、単なるAIチャットではなく、**業務データ・承認・実行履歴を一貫して管理できる不動産PM向け業務ハーネス**の構築を目指します。

**Project Status:** Design Phase  
**Current Baseline:** 不動産PMハーネス設計 v0.2

---

## 1. Project Goals

### 目的

不動産管理会社の日常業務における情報整理、問い合わせ対応、判断支援、承認、業務実行をAIエージェントで支援する基盤を構築します。

特に、次の課題を解決することを目指します。

- 借主からの問い合わせや依頼の受付・記録を一元化する
- 契約・会社・物件ごとの規則を参照した対応案を作成する
- AIによる提案と人間による承認を明確に分離する
- 担当者やオーナーの承認状況を追跡できるようにする
- 業者への依頼や対応履歴をチケット単位で管理する
- AIの判断根拠と実行履歴を後から検証できるようにする

### 基本方針

**AIが判断を支援し、人間が業務上の権限と責任を持つ。**

AIによる提案と、実際の業務上の確定・実行を区別します。承認が必要な操作をAIの判断だけで完了させない設計とします。

---

## 2. MVP Scope

MVPでは、借主対応業務を中心に構築します。

### 対象業務

| 業務 | 内容 |
|------|------|
| 問い合わせ受付 | LINE・メール等からの問い合わせ受付 |
| 設備故障対応 | 故障・不具合の内容整理と対応案作成 |
| コンシェルジュ対応 | 物件や生活に関する問い合わせ・相談 |
| チケット管理 | Ticket ID発行、状態管理、履歴管理 |
| AI分析 | 規則・物件情報・契約情報を参照した対応案作成 |
| 担当者承認 | AIの提案に対する承認・編集・差し戻し |
| オーナー承認 | 必要な案件に対するオーナー承認 |
| 業者手配 | 登録業者の選定、見積依頼、手配状況管理 |
| 完了管理 | 対応結果の記録、完了確認、クローズ |

### MVPの画面

- ログイン
- ダッシュボード
- Ticket一覧・詳細
- 物件一覧・詳細
- 業者マスタ

### MVP対象外

初期段階では、次の機能を対象外とします。

- 家賃管理・入金管理
- 会計・経理
- 契約締結
- 入居・退去管理
- 不動産管理業務全体の完全自動化

将来的な拡張を妨げない構造を意識しつつ、最初は借主対応の業務フローに集中します。

---

## 3. System Architecture

### 基本構成

| Layer | Technology | Responsibility |
|-------|------------|----------------|
| Frontend | React / Vite | 社員向け業務画面 |
| API | Hono / Cloudflare Workers | API・業務処理の入口 |
| Database | Cloudflare D1 | 業務データの正本 |
| Agent Runtime | Cloudflare Durable Objects / Agents SDK | 物件単位のAgent実行環境 |
| Long-running Process | Cloudflare Workflows | Ticket単位の長期業務フロー |
| File Storage | Cloudflare R2 | 写真・動画・見積書等の添付ファイル |
| LLM Gateway | Bifrost | AIモデル・プロバイダーの統合接続 |
| ORM | Drizzle ORM | D1のデータアクセス |
| Authentication | Better Auth（候補） | 社員認証・セッション管理 |

上記は設計上の採用候補・目標構成です。実装時に各製品の最新仕様と利用条件を再確認します。

### データと実行環境の責務

#### Cloudflare D1

業務データの正本として使用します。

- Ticket本体・ステータス
- 承認履歴
- 業者依頼履歴
- 監査ログi>物件・借主・業者等のマスタ情報</li>
    <li>イベント配送管理情報</li>
  </ul>

  <h4>Durable Objects</h4>
  <p>物件単位のAgent実行環境として使用します。</p>
  <ul>
    <li>物件共通コンテキスト</li>
    <li>Ticketごとの会話・分析コンテキスト</li>
    <li>Agentの実行制御</li>
  </ul>
  <p>
    業務データの正本をDurable Objects内だけに保持する設計にはしません。
  </p>

  <h4>Cloudflare Workflows</h4>
  <p>Ticket単位の長期業務フローを管理します。</p>
  <ul>
    <li>担当者承認待ち</li>
    <li>オーナー承認待ち</li>
    <li>業者手配</li>
    <li>対応完了待ち</li>
    <li>再試行・中断・再開等の制御</li>
  </ul>

  <h4>Bifrost</h4>
  <p>
    LLM接続の統合ゲートウェイとして使用します。
    複数のモデル・プロバイダーを切り替えられる構成とし、
    特定のAIプロバイダーへの依存を抑えます。
  </p>
</div>

<hr />

<div id="business-flow">
  <h2>4. Core Business Flow</h2>
  <p>基本的なTicket処理フローは次のとおりです。</p>
  <ol>
    <li>借主から問い合わせを受け付ける</li>
    <li>Ticket IDを発行し、受付内容を記録する</li>
    <li>物件・部屋・借主を特定する</li>
    <li>Agentが関連情報・適用規則を参照する</li>
    <li>AIが状況分析と対応案を作成する</li>
    <li>担当営業が提案を確認・編集・承認する</li>
    <li>必要に応じてオーナー承認を取得する</li>
    <li>必要に応じて登録業者へ見積・対応を依頼する</li>
    <li>借主への案内と対応状況を管理する</li>
    <li>対応結果を記録し、Ticketをクローズする</li>
  </ol>
  <p>
    物件を特定できない問い合わせは共通受付で管理し、
    特定後に該当物件の処理へ引き継ぎます。
  </p>
  <p>
    緊急性の高い案件は通常の承認待ちフローから分離し、
    即時通知・エスカレーションを行う設計とします。
  </p>
</div>

<hr />

<div id="design-principles">
  <h2>5. Important Design Principles</h2>

  <h3>5.1 業務データの一元管理</h3>
  <p>
    D1を業務データの正本とします。
    Agentの会話コンテキストや実行状態と、業務上の確定データを分離します。
  </p>

  <h3>5.2 Human-in-the-Loop</h3>
  <p>
    AIの提案と、人間による承認・実行を分離します。
    オーナー承認は原則ONとし、権限を持つ担当者が理由を記録したうえで
    スキップできる設計とします。
  </p>

  <h3>5.3 Ticket単位の状態管理</h3>
  <p>
    Ticketごとに状態・承認・業者依頼・実行履歴を管理します。
    承認は特定の提案バージョンに紐付け、差し戻し後に古い提案が
    誤って承認されないようにします。
  </p>

  <h3>5.4 Reliable Event Processing</h3>
  <p>
    D1の業務データ更新とOutboxイベント登録を同一トランザクションで
    処理する設計とします。
    イベント配送には再試行・冪等性を設け、二重処理や二重発注を防ぎます。
  </p>

  <h3>5.5 Auditability</h3>
  <p>
    AIの判断と業務上の操作を後から追跡できるようにします。
  </p>
  <ul>
    <li>参照した規則とバージョン</li>
    <li>AIモデル・プロバイダー</li>
    <li>プロンプトのバージョン</li>
    <li>AIの提案内容と提案バージョン</li>
    <li>担当者・オーナーの承認履歴</li>
    <li>業者への依頼と実行結果</li>
  </ul>

  <h3>5.6 Security and Privacy</h3>
  <ul>
    <li>役割に応じたアクセス制御</li>
    <li>個人情報の最小限利用</li>
    <li>LLMへの送信情報の最小化</li>
    <li>添付ファイルのアクセス制御</li>
    <li>承認リンクの有効期限・ワンタイム性</li>
    <li>外部入力によるプロンプトインジェクション対策</li>
    <li>操作・アクセスの監査記録</li>
  </ul>
</div>

<hr />

<div id="roadmap">
  <h2>6. Development Roadmap</h2>

  <h3>Phase 0: Design Baseline</h3>
  <p>業務要件とアーキテクチャを確定します。</p>
  <ul>
    <li>業務フロー</li>
    <li>Ticket状態遷移設計</li>
    <li>D1 ER図・テーブル定義</li>
    <li>Property Agent設計</li>
    <li>Workflow設計</li>
    <li>Outbox / Inbox設計</li>
    <li>承認・権限設計</li>
    <li>R2添付ファイル設計</li>
    <li>AI監査設計</li>
    <li>個人情報保護設計</li>
    <li>障害復旧設計</li>
  </ul>

  <h3>Phase 1: MVP Foundation</h3>
  <ul>
    <li>リポジトリ・開発環境構築</li>
    <li>認証</li>
    <li>社員向け基本UI</li>
    <li>D1スキーマ</li>
    <li>物件・業者マスタ</li>
    <li>Ticket受付・一覧・詳細</li>
  </ul>

  <h3>Phase 2: Agent Integration</h3>
  <ul>
    <li>Property Agent</li>
    <li>Bifrost接続</li>
    <li>規則・物件情報の参照</li>
    <li>AI分析・対応案作成</li>
    <li>AI提案履歴</li>
  </ul>

  <h3>Phase 3: Approval Workflow</h3>
  <ul>
    <li>担当者承認</li>
    <li>オーナー承認</li>
    <li>差し戻し</li>
    <li>承認通知</li>
    <li>Workflow連携</li>
  </ul>

  <h3>Phase 4: Vendor Operations</h3>
  <ul>
    <li>業者選定</li>
    <li>見積依頼</li>
    <li>業者手配</li>
    <li>対応状況管理</li>
    <li>完了確認</li>
  </ul>

  <h3>Phase 5: Hardening</h3>
  <ul>
    <li>権限・セキュリティ強化</li>
    <li>冪等性・再試行検証</li>
    <li>監査ログ検証</li>
    <li>障害復旧テスト</li>
    <li>運用監視</li>
    <li>本番運用条件の確認</li>
  </ul>
</div>

<hr />

<div id="non-functional-requirements">
  <h2>7. Non-Functional Requirements</h2>
  <p>実装時には、次の観点を検証します。</p>
  <ul>
    <li>データ整合性</li>
    <li>二重受付・二重発注の防止</li>
    <li>非同期処理の再試行と障害復旧</li>
    <li>Agentの並行実行制御</li>
    <li>個人情報・添付ファイルの保護</li>
    <li>AIモデル切り替え時の互換性</li>
    <li>業務操作の監査可能性</li>
    <li>Cloudflare各サービスの利用上限・料金</li>
  </ul>
  <p>
    特に、Agentの実行状態と業務データの不整合、イベントの重複配送、
    承認後の提案内容変更を重要な検証対象とします。
  </p>
</div>

<hr />

<div id="repository-scope">
  <h2>8. Repository Scope</h2>
  <p>このリポジトリでは、次の内容を管理します。</p>
  <ul>
    <li>不動産PMハーネスの設計ドキュメント</li>
    <li>アーキテクチャ・データモデル</li>
    <li>MVPアプリケーション</li>
    <li>Agent・Workflow実装</li>
    <li>テスト・検証コード</li>
    <li>開発・運用手順</li>
  </ul>
  <p>
    設計と実装の状態を区別し、未実装の機能を実装済みとして
    扱わないことを原則とします。
  </p>
</div>

<hr />

<div id="guiding-principle">
  <h2>9. Guiding Principle</h2>
  <p>
    <strong>
      不動産管理業務を、AIが安全に支援し、
      人間が責任を持って実行できる仕組みにする。
    </strong>
  </p>
  <p>
    本プロジェクトは、AIチャットを追加した不動産管理システムではありません。
  </p>
  <p>
    業務データ、Agent、承認、外部サービス、実行履歴を接続し、
    継続的に業務を遂行できる不動産PM向けハーネスの構築を目指します。
  </p>
</div>

<hr />

<div id="project-information">
  <h2>10. Project Information</h2>
  <table border="1">
    <tbody>
      <tr><th scope="row">Project Name</th><td>Property Management Harness</td></tr>
      <tr><th scope="row">Repository</th><td><code>property-pm-harness</code></td></tr>
      <tr><th scope="row">Japanese Name</th><td>不動産PMハーネス</td></tr>
      <tr><th scope="row">Design Baseline</th><td>v0.2</td></tr>
      <tr><th scope="row">Current Status</th><td>Design Phase</td></tr>
      <tr><th scope="row">Initial Target</th><td>Tenant Support MVP</td></tr>
      <tr><th scope="row">Primary Runtime</th><td>Cloudflare</td></tr>
      <tr><th scope="row">LLM Gateway</th><td>Bifrost</td></tr>
    </tbody>
  </table>
</div>

</body>
</html>

