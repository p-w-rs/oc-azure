// oc-azure in OpenCode Desktop: the Azure tab of Settings › Accounts (the page itself is shared; see accounts.ts).
import plugin from "@opencode/plugin"
import { setupAccounts } from "./accounts"

export default plugin.defineWindow(ctx => {
  setupAccounts(ctx, { service: "azure", rpcId: "oc-azure.admin", title: "Azure", icon: "servers" })
})
