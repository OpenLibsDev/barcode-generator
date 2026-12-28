<script>
  import BarcodeGenerator from "@openlibsdev/barcode-generator";

  let { data = "590123412345", format = "EAN13" } = $props();
  let state = $derived(BarcodeGenerator.normalize({ format, data }));
  let valid = $derived(BarcodeGenerator.isValid(state, state.data));

  async function download() {
    const { name, blob } = await BarcodeGenerator.exportFile(state, "png");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }
</script>

{#if !valid}
  <p>Not a valid {format} code: {data}</p>
{:else}
  <!-- svgFor returns the barcode as SVG markup -->
  <div>{@html BarcodeGenerator.svgFor(state, state.data)}</div>
  <button onclick={download}>Download PNG</button>
{/if}
