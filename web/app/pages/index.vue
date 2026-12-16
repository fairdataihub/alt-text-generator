<script setup lang="ts">
const toast = useToast();

const imageUrl = ref(
  "https://cdn.fairdataihub.org/gallery/2024-07-14%20-%20BOSC%202024%20Conference/PXL_20230724_170941285.jpg",
);
const prompt = ref("");
const loading = ref(false);
const result = ref("");
const error = ref("");
const previewFailed = ref(false);

// Only load a preview once the URL is valid, not on every partial edit
const previewUrl = computed(() => {
  const validation = validateImageUrl(imageUrl.value);

  return validation.isValid ? validation.url : "";
});

// The messages and alt text on screen belong to the previous image
watch(imageUrl, () => {
  previewFailed.value = false;
  error.value = "";
  result.value = "";
});

const generateAltText = async () => {
  error.value = "";
  result.value = "";

  const validation = validateImageUrl(imageUrl.value);
  if (!validation.isValid) {
    error.value = validation.error;

    return;
  }

  loading.value = true;

  try {
    result.value = await $fetch<string>("/api/generate", {
      query: {
        imageUrl: validation.url,
        ...(prompt.value.trim() && { prompt: prompt.value.trim() }),
      },
      responseType: "text",
    });
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
};

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(result.value);
    toast.add({ title: "Copied to clipboard", color: "success" });
  } catch {
    toast.add({ title: "Could not copy to clipboard", color: "error" });
  }
};
</script>

<template>
  <UContainer class="flex min-h-screen items-center justify-center py-6">
    <div class="w-full max-w-2xl space-y-6">
      <div class="text-center">
        <h1 class="text-4xl font-bold">Alt Text Generator</h1>
        <p class="mt-2 text-gray-600 dark:text-gray-400">
          Enter an image URL and optional prompt to generate alt text
        </p>
      </div>

      <UCard>
        <template #header>
          <h2 class="text-xl font-semibold">Generate Alt Text</h2>
        </template>

        <div class="flex flex-col space-y-4">
          <UFormField label="Image URL" name="imageUrl" required>
            <UInput
              v-model="imageUrl"
              type="url"
              placeholder="https://example.com/image.jpg"
              :disabled="loading"
            >
              <template #trailing>
                <UButton
                  v-if="imageUrl"
                  color="neutral"
                  variant="ghost"
                  icon="i-heroicons-x-mark"
                  :disabled="loading"
                  aria-label="Clear image URL"
                  @click="imageUrl = ''"
                />
              </template>
            </UInput>
          </UFormField>

          <UFormField label="Prompt (optional)" name="prompt">
            <UInput
              v-model="prompt"
              type="text"
              placeholder="Describe this image in one concise sentence for alt text."
              :disabled="loading"
            >
              <template #trailing>
                <UButton
                  v-if="prompt"
                  color="neutral"
                  variant="ghost"
                  icon="i-heroicons-x-mark"
                  :disabled="loading"
                  aria-label="Clear prompt"
                  @click="prompt = ''"
                />
              </template>
            </UInput>
          </UFormField>

          <UButton
            block
            :loading="loading"
            :disabled="!imageUrl"
            @click="generateAltText"
          >
            Generate Alt Text
          </UButton>
        </div>
      </UCard>

      <UAlert v-if="error" color="error" variant="soft" :title="error" />

      <div v-if="previewUrl || result" class="grid gap-6 md:grid-cols-2">
        <UCard v-if="previewUrl">
          <template #header>
            <h3 class="text-lg font-semibold">Image Preview</h3>
          </template>
          <div class="flex items-center justify-center">
            <p v-if="previewFailed" class="text-sm text-gray-600">
              Failed to load image. Please check the URL.
            </p>
            <img
              v-else
              :src="previewUrl"
              alt="Preview"
              class="max-h-96 w-full rounded-lg object-contain"
              @error="previewFailed = true"
            />
          </div>
        </UCard>

        <UCard v-if="result">
          <template #header>
            <h3 class="text-lg font-semibold">Generated Alt Text</h3>
          </template>
          <div class="space-y-2">
            <p class="text-base leading-relaxed">{{ result }}</p>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-heroicons-clipboard-document"
              @click="copyToClipboard"
            >
              Copy to Clipboard
            </UButton>
          </div>
        </UCard>
      </div>
    </div>
  </UContainer>
</template>
