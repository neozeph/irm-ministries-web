import { expect, it, vi } from "vitest";
import { csvText, makePdf, exportSheet } from "./exports";
import { readFileSync } from "node:fs";
it("escapes CSV cells, unicode, newlines and spreadsheet formula input", () => {
  const csv = csvText({
    title: "Test",
    filename: "test",
    headers: ["Name"],
    rows: [['José "Santos"\nJr.'], ["=SUM(A1)"]],
  });
  expect(csv).toContain('"José ""Santos""\nJr."');
  expect(csv).toContain('"\'=SUM(A1)"');
});
it("generates a real multipage PDF with a local Unicode font and long wrapped rows", async () => {
  const font = readFileSync("public/fonts/google-sans-flex-medium-pdf.ttf").toString("base64");
  const blob = await makePdf(
    {
      title: "IRM Ministries",
      filename: "test",
      headers: ["Name", "Amount"],
      rows: Array.from({ length: 100 }, () => [
        "José Santos — attendance sheet",
        "₱100.00",
      ]),
    },
    font,
  );
  expect(blob.type).toBe("application/pdf");
  expect(blob.size).toBeGreaterThan(5000);
});

it("generates a summary/chart-only PDF without an empty attendee table",async()=>{
 const blob=await makePdf({title:"Monthly report",filename:"report",headers:[],rows:[],summary:["Total Giving: PHP 200000.00"],charts:[{title:"Weekly Giving",data:[{label:"1-7 Nov",value:200000}],money:true}]},readFileSync("public/fonts/google-sans-flex-medium-pdf.ttf").toString("base64"));
 expect(blob.type).toBe("application/pdf");expect(blob.size).toBeGreaterThan(1000);
});

it('009 skips CSV construction when already cancelled',async()=>{
 await exportSheet({title:'Cancelled',filename:'cancelled',headers:['Name'],get rows(): (string|number)[][] {throw Error('Cancelled CSV must not be built');}},'csv',()=>false);
});
it('009 skips PDF font work when already cancelled',async()=>{
 const fetcher=vi.fn(async()=>{throw Error('Cancelled PDF must not fetch a font');});vi.stubGlobal('fetch',fetcher);
 try{await exportSheet({title:'Cancelled',filename:'cancelled',headers:['Name'],rows:[['Fictional']]},'pdf',()=>false);expect(fetcher).not.toHaveBeenCalled();}
 finally{vi.unstubAllGlobals();}
});
