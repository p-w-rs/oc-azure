// Installs (or updates) the plugin's own Azure CLI, ssh, scp, sftp and rsync into the data directory. Also runs on first use.
import { pluginDataDir } from "oc-secure-kit"
import { AzureService } from "../plugin/service.ts"
const service = await AzureService.open(pluginDataDir("oc-azure", process.env.OC_AZURE_DATA_DIR || undefined))
console.log(`az: ${await service.azCommand(line => console.log(line))}`)
await service.tools.prune()
await service.removeOldLayout()
service.dispose()
