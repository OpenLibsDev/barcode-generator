import BarcodeGenerator from "@openlibsdev/barcode-generator";

export default function Barcode({ data = "590123412345", format = "EAN13" }) {
  const state = BarcodeGenerator.normalize({ format, data });
  const valid = BarcodeGenerator.isValid(state, state.data);

  async function download() {
    const { name, blob } = await BarcodeGenerator.exportFile(state, "png");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (!valid) return <p>Not a valid {format} code: {data}</p>;
  return (
    <>
      {/* svgFor returns the barcode as SVG markup */}
      <div dangerouslySetInnerHTML={{ __html: BarcodeGenerator.svgFor(state, state.data) }} />
      <button onClick={download}>Download PNG</button>
    </>
  );
}
