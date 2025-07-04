# Setting Up Debug Mode with GitHub Copilot

GitHub Copilot can run your React app and read the log stream, but you need three things in place:

1. **Agent mode** must be enabled
2. The **debugger** must launch the app in an integrated terminal  
3. Your project needs a **launch.json** that Copilot (or VS Code itself) can reuse

Follow the steps below and Copilot's agent will be able to execute npm start, open a browser, and watch both the Debug Console and the terminal output.

## 1. Enable Copilot Agent Mode and Terminal Tools

| Step | Where | Why |
|------|-------|-----|
| **Turn on Agent mode** | VS Code → Cog ⚙️ → Settings → GitHub → Copilot → Chat: Mode → Agent | Agent mode can run multi-step tasks, execute terminal commands and monitor their output |
| **Allow the terminal and tasks tools** | Copilot Chat panel → Tools icon → ✓ Terminal ✓ Tasks | Without these permissions, Copilot cannot start or observe your dev server |
| **Optional: Install latest VS Code Insider build** | [code.visualstudio.com](https://code.visualstudio.com) | Stable now includes Agent mode, but Insider gets fixes first |

> **💡 Tip:** In the chat panel you can type `/startDebugging` or simply ask "Run the React app" – Copilot will pick the right launch configuration if one exists.

## 2. Create (or Let Copilot Create) a React Debug Configuration

Open the **Run & Debug** sidebar (`⇧⌘D`) and click **create a launch.json**. Choose **Web App (Edge)** or **Chrome**. Then edit it so that it starts your dev server and uses the integrated terminal:

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug React (Chrome, integrated terminal)",
      "type": "pwa-chrome",
      "request": "launch",
      "url": "http://localhost:3000",
      "webRoot": "${workspaceFolder}/src",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["start"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

**Resources:**
- The [VS Code React tutorial](https://code.visualstudio.com) shows the minimal variant that launches Edge; you just adjust the port
- A [Chrome-based recipe with screenshots](https://webdevstudios.com) is also available
- Setting `console: "integratedTerminal"` guarantees Copilot sees the raw output rather than the separate internal console

## 3. How Copilot Reads the Output

In Agent mode Copilot ["monitors terminal and test output and iterates until the task is complete"](https://code.visualstudio.com).

Key points:
- The integrated terminal stream, plus anything printed to `console.log`, appears in the VS Code Debug Console; Copilot can parse that too
- If you prefer, Copilot can generate the launch.json for you and start debugging directly from chat

### Known Limitations (Preview)

Some users report that the agent occasionally misses or hangs on terminal output. Work-arounds:

- **Keep your shell prompt simple** – fancy PS1 sequences can confuse the parser
- **Wait for the command to exit cleanly** (npm start keeps running; that is fine because Chrome attach happens earlier)
- **If Copilot stops reacting**, cancel the chat run and rerun the prompt

## 4. Optional: Copilot from the Command Line

You can also launch and debug via the GitHub CLI extension:

```bash
gh copilot suggest "run npm start in integrated terminal"
```

- The `gh copilot explain` and `gh copilot suggest` sub-commands open an interactive session and can even execute commands once you set the `ghcs` alias ([docs](https://docs.github.com)). This is handy when you are outside VS Code.
- For extension authors, the `gh-debug-cli` tool gives a verbose log of an agent's reasoning while it runs, including SSE events and full traces ([docs](https://docs.github.com)).

## 5. Troubleshooting Checklist

| Problem | Solution |
|---------|----------|
| **App never starts** | Confirm `runtimeExecutable` is npm (or yarn, pnpm) and that `start` exists in package.json |
| **Breakpoints ignored** | Use the Chrome/Edge debug type and ensure the url matches your dev-server port ([VS Code docs](https://code.visualstudio.com), [WebDev Studios guide](https://webdevstudios.com)) |
| **Agent stuck on spinner** | This is a known preview bug being tracked by Microsoft ([GitHub issue](https://github.com)). Cancel and retry, or switch back to Ask mode for that step |
| **No logs in Debug Console** | If your code prints straight to stdout rather than console.log, set `"outputCapture": "std"` in launch.json ([VS Code docs](https://code.visualstudio.com)) |

## Quick Recap

1. ✅ **Enable Agent mode** and approve Terminal tool
2. ✅ **Use launch.json** that runs npm start in the integrated terminal
3. ✅ **Start debugging** from the Copilot chat (`/startDebugging`) or the green arrow
4. ✅ **Watch Copilot** read stdout, suggest fixes and even rerun the app when tests pass

That configuration lets the Copilot agent see everything you see in the console, making step-through debugging and AI-assisted fixes part of a single loop. Happy debugging! 🎉
