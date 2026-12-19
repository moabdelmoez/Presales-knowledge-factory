# Presales Knowledge Factory

Keep the RFP, discovery notes, and proposal drafts for an opportunity in one knowledge base. OpenKB compiles the documents into a linked Markdown wiki. Use the Presales interface to ask questions, check the source documents, and find gaps before submitting a proposal.

This checkout includes the modified React interface, OpenKB server and CLI, PageIndex integration, prompts, templates, and skills. One server runs the UI and API. You do not need a separate OpenKB checkout.

## Run locally

Install [Git](https://git-scm.com/downloads), [Node.js 24 with npm](https://nodejs.org/en/download), and [uv](https://docs.astral.sh/uv/getting-started/installation/). Run these commands in a terminal.

```sh
git clone https://github.com/moabdelmoez/Presales-knowledge-factory.git
cd Presales-knowledge-factory
npm run setup
npm start
```

Open [Presales Knowledge Factory](http://127.0.0.1:7566/). You can create a knowledge base without an API key. Compiling documents and asking questions require a configured model.

## Try a sample RFP

1. Open **Settings → Model**. Enter a model ID available to your account and the matching **API Key**. Select **Save changes**. See [provider setup](INSTALL.md#connect-a-model) for OpenRouter and compatible endpoints.
2. Go to **Home → New knowledge base**, name it `demo-rfp`, and select **Create**.
3. Select **demo-rfp** in the sidebar. Open **Documents** and upload [examples/pilot-rfp.md](examples/pilot-rfp.md) from the clone. Stay on the page until compilation finishes.
4. Return to **Home**, select **demo-rfp**, and ask **What must we submit, and which decision is still open?**

Compare the answer with the sample. It calls for a deployment diagram and a test plan. The hosting region is still open.

**Before using client material**, check where your selected model processes documents. Uploading a file starts compilation automatically and may incur provider charges. Use the sample first.

## More help

- [Installation, configuration, updates, and troubleshooting](INSTALL.md)
- [Local API explorer](http://127.0.0.1:7566/docs) while the server is running
- [OpenKB architecture](assets/openkb-architecture.webp) and [upstream examples](https://github.com/VectifyAI/OpenKB/tree/ff54396e575ee6feb0113b631a34caa082b441cc/examples)

## Attribution

Based on [VectifyAI/OpenKB](https://github.com/VectifyAI/OpenKB/tree/ff54396e575ee6feb0113b631a34caa082b441cc) with [PageIndex](https://github.com/VectifyAI/PageIndex). See the [Apache 2.0 license](LICENSE) and [changes from upstream](NOTICE).
