import { test, expect } from "@playwright/test"

// The CI live server uses an ephemeral random owner code, never a real key.
// Browser paths here use an incorrect code or intercept POSTs; no live translation.
const wrongCode = "a-synthetic-incorrect-code"
async function openLive(page: import("@playwright/test").Page) {
  await page.goto("/")
  await page.getByRole("button",{name:"Live translation",exact:true}).click()
  await page.getByRole("checkbox").check()
  await page.getByLabel("Demo access code").fill(wrongCode)
}

test("live mode is gated; a wrong code is denied by the production server", async ({page}) => {
  await page.goto("/")
  await page.getByRole("button",{name:"Live translation",exact:true}).click()
  await expect(page.getByLabel("Demo access code")).toBeDisabled()
  await expect(page.getByRole("button",{name:"Translate fictional text"})).toBeDisabled()
  await page.getByRole("checkbox").check()
  await page.getByLabel("Demo access code").fill(wrongCode)
  await page.getByLabel("Fictional text (review before sending)").fill("Fictional sample")
  await page.getByRole("button",{name:"Translate fictional text"}).click()
  await expect(page.getByTestId("translation-error")).toContainText("Access denied")
  await expect(page.getByText("Conversation History",{exact:true})).toHaveCount(0)
  await page.getByRole("checkbox").uncheck()
  await expect(page.getByLabel("Demo access code")).toHaveValue("")
  await expect(page.getByLabel("Fictional text (review before sending)")).toHaveValue("")
})

test("clear invalidates an in-flight request and erases local text and code", async ({page}) => {
  await openLive(page)
  let pending=false
  let release!: () => void
  const gate = new Promise<void>(resolve=>{ release=resolve })
  await page.route("**/*", async route => {
    if (route.request().method()==="POST") { pending=true; await gate; await route.abort() }
    else await route.continue()
  })
  await page.getByLabel("Fictional text (review before sending)").fill("Fictional sample")
  await page.getByRole("button",{name:"Translate fictional text"}).click()
  await expect.poll(()=>pending).toBe(true)
  await page.getByRole("button",{name:"Clear History"}).click()
  const failed = page.waitForEvent("requestfailed", {predicate: request => request.method() === "POST"})
  release()
  await failed
  await expect(page.getByLabel("Fictional text (review before sending)")).toHaveValue("")
  await expect(page.getByLabel("Demo access code")).toHaveValue("")
  await expect(page.getByTestId("translation")).toHaveText("Translation will appear here.")
  await expect(page.getByText("Conversation History",{exact:true})).toHaveCount(0)
  await expect(page.getByTestId("translation-error")).toHaveCount(0)
})

test("speech input is explicit, and final recognition does not auto-submit", async ({page}) => {
  await page.addInitScript(() => {
    class MockRecognition {
      continuous=false; interimResults=false; lang=""
      onresult: ((event:unknown)=>void)|null=null
      onerror=null; onend: (()=>void)|null=null
      start() {
        setTimeout(()=>{
          this.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:"Fictional sample"}}]})
          this.onend?.()
        },10)
      }
      abort() {}
    }
    Object.defineProperty(window,"SpeechRecognition",{value:MockRecognition,configurable:true})
  })
  let posts=0
  page.on("request",req=>{if(req.method()==="POST") posts++})
  await openLive(page)
  await page.getByRole("button",{name:"Start recording"}).click()
  await expect(page.getByLabel("Fictional text (review before sending)")).toHaveValue("Fictional sample")
  expect(posts).toBe(0)
  await page.getByRole("button",{name:"Clear History"}).click()
  await expect(page.getByLabel("Fictional text (review before sending)")).toHaveValue("")
})
