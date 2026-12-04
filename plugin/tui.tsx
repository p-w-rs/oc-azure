// oc-azure in the OpenCode TUI: /azure opens what Settings > Azure shows in OpenCode Desktop:
// accounts, sign-in in the browser or with a code, a service principal's secret in a masked
// field, the default subscription, the Azure CLI, permissions, export and import.
import { accountItems, accountSummary, define, newAccountItem, submenu, type Admin, type Item } from "./tui-admin.js"
import { AzureRpc, inherited, type StateView } from "./rpc.js"

const LABELS: Record<string, string> = { read: "read", write: "change", spend: "create/start (costs)", delete: "delete", admin: "roles & admin", ssh: "SSH into VMs", manage: "edit account", remove: "remove account" }
const GROUPS: Record<string, readonly string[]> = {
  Resources: ["resources-read", "resources-write", "resources-spend", "resources-delete", "resources-admin", "ssh"],
  "Entra ID & Microsoft 365": ["identity-read", "identity-write", "identity-spend", "identity-delete", "identity-admin"],
  "Azure DevOps": ["devops-read", "devops-write", "devops-spend", "devops-delete", "devops-admin"],
  "AI services": ["ai-read", "ai-write", "ai-spend", "ai-delete", "ai-admin"],
  "CLI & other": ["other-read", "other-write", "other-spend", "other-delete", "other-admin"],
  Account: ["manage", "remove"],
}
const labels = Object.fromEntries(Object.values(GROUPS).flat().map(capability => [capability, LABELS[capability.replace(/^(resources|identity|devops|ai|other)-/, "")] ?? capability]))

export default define<StateView>({
  id: "oc-azure.tui",
  title: "Azure",
  slash: "azure",
  description: "Azure accounts for the az CLI: sign-in, subscriptions, permissions",
  rpc: AzureRpc,
  bundle: true,
  menu: state => [
    ...(state.cli !== "ready" ? [{
      title: state.cli === "installing" ? "Installing the Azure CLI…" : "Install the Azure CLI", category: "Setup",
      description: "the plugin's own copy (Pixi); nothing system-wide", disabled: state.cli === "installing",
      run: (a: Admin) => a.try("installCli", {}, "Installing the Azure CLI"),
    }] : []),
    ...state.accounts.map(account => submenu(account.id, accountSummary(account, account.tenant, account.subscription && `subscription ${account.subscription}`,
      account.running?.length ? `${account.running.length} VM(s) running` : undefined), "Accounts", () => {
      const extra: Item[] = []
      if (account.subscriptions?.length) {
        extra.push({
          title: "Default subscription…", description: account.subscription ?? "none",
          run: async (a: Admin) => {
            const subscription = await a.select<string | null>("Default subscription", [
              ...account.subscriptions!.map(item => ({ title: item.name, value: item.id, description: item.id })),
              { title: "(none)", value: null },
            ], account.subscription ?? null)
            if (subscription !== undefined) await a.try("updateAccount", { id: account.id, subscription }, "Saved")
          },
        })
      }
      return accountItems(account, {
        signIn: account.auth === "browser" || (account.auth === "serviceprincipal" && account.secretSet),
        device: account.auth === "device",
        ...(account.auth === "serviceprincipal" && { credential: { method: "setSecret", field: "secret", title: "the client secret", description: "the service principal's secret" } }),
        setDefault: true, permissions: { groups: GROUPS, labels }, inherited, extra,
      })
    })),
    newAccountItem({ auth: "sign-in (browser, device or serviceprincipal)", tenant: "tenant (domain or directory id)", clientId: "client id (service principals)" }),
  ],
})
