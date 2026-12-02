/** Use the installed Desktop's official management entry with its bundled package manager. */
import {runDesktopCli} from '../../.runtime/plugin-managed-setup/desktop-runtime-0.2.2-rc.5/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js';
await runDesktopCli('/Applications/DeepSeek Harness.app/Contents/Resources/runtime');
