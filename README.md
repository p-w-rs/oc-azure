# oc-azure

Azure for OpenCode agents through the **Azure CLI in the agent's own shell**:
resources and subscriptions, VMs (including SSH and rsync into Linux VMs),
costs, Entra ID and Microsoft Graph, Azure DevOps and Azure AI. The plugin keeps
a separate Microsoft sign-in per account, supplies it only to the commands that
run `az`, and checks **what each command does** against a permission table:
reads run, ordinary changes run, and creating or starting billable resources,
deleting and role/directory changes ask. macOS and Linux; the current OpenCode (2.6.7) and
Pixi.

## How it works

- The plugin brings its own tools: a pinned Azure CLI (Python), `ssh`, `scp`,
  `sftp`, `rsync` and `ssh-keygen`, conda-forge and PyPI packages installed with
  Pixi into `~/.local/share/oc-azure/tools` (about 490 MB, once per version).
  `pixi run --locked install` sets them up, and the plugin repairs them when
  OpenCode loads it. Commands that use `az` or `$AZURE_SSH_CONFIG` run with these
  tools first on their `PATH`, so they work the same on every computer, even one
  without an Azure CLI, OpenSSH or rsync. Everything else stays plain OpenCode.
  Until the tools are installed (for example, after an offline install), `az`
  commands are told to wait and ssh uses the system's, with a note. Older
  versions of the tools, and the single-folder layout of oc-azure 1.0.6 and
  earlier, are removed automatically. Nothing is installed system-wide.
- Each such command gets a private, temporary CLI profile with that account's
  token cache. Refreshed tokens are saved back encrypted; nothing is left in
  `~/.azure`, and tokens the CLI prints are masked.
- Before the command runs, every `az …` in it is classified (e.g.
  `az vm create` → resources-spend, `az group delete` → resources-delete,
  `az rest --method post --url https://graph.microsoft.com/v1.0/groups` →
  identity-admin). If one is not allowed, the command still runs but signed
  out, and the agent is told why.
- Several accounts: `AZ_ACCOUNT=<id> az …`.

## Accounts and sign-in

One account = one Microsoft identity in one tenant; its subscriptions come with
the sign-in.

| `auth` | How |
|---|---|
| `browser` (default) | Microsoft sign-in in a browser on the OpenCode computer: SSO, MFA, Conditional Access |
| `device` | A code at microsoft.com/devicelogin on any device (remote servers) |
| `serviceprincipal` | App id + tenant; the client secret is entered in Settings › Accounts or with `pixi run secret-set` |

## What agents get

| Tool | |
|---|---|
| `azure_list` | Accounts, subscriptions, running VMs with estimated $/hr (Azure list prices) and SSH aliases. The tool description lists only accounts and subscriptions, so it stays fixed and prompt caching keeps working |
| `azure_ssh_setup` | Adds the plugin's SSH key to a running Linux VM (`az vm user update`; no restart) |
| `azure_account_upsert` / `_remove`, `azure_signin`, `azure_refresh`, `azure_request_secret` | Setup |

Plus `az` itself, and for VMs with a public IP:

```sh
ssh -F "$AZURE_SSH_CONFIG" az-work-dev-box 'uname -a'
rsync -az -e "ssh -F '$AZURE_SSH_CONFIG'" ./src/ az-work-dev-box:~/src/
```

The `azure` skill covers subscriptions and queries, money (stop vs deallocate,
prices, tags, cost queries), VMs and SSH (and `az vm run-command` when there is
no public IP), Graph (mail, Teams, SharePoint), DevOps and Azure AI.

## Permissions

Per account, for resources, Entra ID & Microsoft 365, Azure DevOps, AI services
and CLI/other: read, change, **create/start (costs)**, delete, roles & admin;
plus SSH into VMs and edit/remove account. Defaults: reads, changes and SSH run;
costs, deletes, admin and unknown writes ask. Every cell is editable in the Azure tab of **Settings › Accounts**
in the Desktop app, or with `/azure` in the terminal; **Allow
always** on a prompt writes allow. Azure's own roles still apply.

## In the terminal

The OpenCode TUI has the same view: type `/azure` (or pick it in the command palette,
Ctrl-P). It shows your accounts, sign-in in the browser or with a code, a service principal's secret, the default subscription, installing the plugin's Azure CLI, permissions, and export and import. Secrets are typed into a masked field and go straight to the plugin,
as in the desktop app; the agent only learns that they are set.

## Install

Requires the current [OpenCode](https://opencode.ai) (2.6.7; CLI or Desktop) and [Pixi](https://pixi.sh); macOS or Linux.

```sh
pixi exec git clone https://github.com/p-w-rs/oc-azure.git && cd oc-azure   # git from conda-forge
pixi run --locked install          # runs the tests, sets up its own tools, then installs a verified snapshot
```

OpenCode picks up the change by itself (or use `/reload`).
Then open **Settings › Accounts › Azure** (or `/azure` in a
session) and add an account, or from a terminal: `pixi run signin work --tenant company.com`.
Agents can also set things up for you when you ask.

```sh
pixi run --locked install-status   # what is installed, and whether its files are intact
pixi run --locked rollback         # back to the previous snapshot
pixi run --locked uninstall        # removes only this plugin's entry; your data stays
```

Updating: `pixi exec git pull && pixi run --locked install`. Accounts, sign-ins and permissions live in
`~/.local/share/oc-azure` and survive updates; move them between computers with **Export** / **Import** in the view.

## Development

```sh
pixi run --locked test            # fake az (profile/token-cache behavior) + a real local sshd;
                                  # installs the plugin's own tools once into .local/test-tools
pixi run --locked smoke-host      # real OpenCode CLI (pinned in the script), scripted model, fake az
```
