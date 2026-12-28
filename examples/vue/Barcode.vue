<script setup>
import { computed } from "vue";
import BarcodeGenerator from "@openlibsdev/barcode-generator";

const props = defineProps({ data: { type: String, default: "590123412345" }, format: { type: String, default: "EAN13" } });
const state = computed(() => BarcodeGenerator.normalize({ format: props.format, data: props.data }));
const valid = computed(() => BarcodeGenerator.isValid(state.value, state.value.data));
// svgFor returns the barcode as SVG markup
const svg = computed(() => valid.value ? BarcodeGenerator.svgFor(state.value, state.value.data) : "");

async function download() {
  const { name, blob } = await BarcodeGenerator.exportFile(state.value, "png");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <p v-if="!valid">Not a valid {{ format }} code: {{ data }}</p>
  <template v-else>
    <div v-html="svg" />
    <button @click="download">Download PNG</button>
  </template>
</template>
