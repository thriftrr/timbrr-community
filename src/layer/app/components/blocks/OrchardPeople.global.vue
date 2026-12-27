<script setup>
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
 const own = computed(() => props.data.from === 'own');
 const { entries } = await useEntries(() => (own.value ? { collection: '' } : props.data.source));
 const words = (field) => (typeof field?.text === 'string' && field.text ? field.text : typeof field?.value === 'string' ? field.value : '');

 // Everyone as { name, role, photo, to }, from the collection or typed here.
 // A typed person keeps their index, so the canvas edits them in place.
 const people = computed(() =>
  own.value
   ? props.data.people.map((person, index) => ({ id: `p${index}`, index, name: person.name, role: person.role, photo: canvas || safeSrc(person.photo?.src) ? person.photo : null, to: safeHref(person.to) }))
   : (entries.value ?? []).map((entry) => {
      const picture = entry.fields?.find((field) => field.kind === 'image')?.value;
      return { id: entry.id, index: -1, name: entry.title, role: words(entry.fields?.find((field) => field.key === props.data.role_field)), photo: picture && typeof picture === 'object' && picture.src ? picture : null, to: entry.path || '' };
     }),
 );
 const pictured = computed(() => people.value.filter((person) => person.photo));
 const named = computed(() => people.value.filter((person) => !person.photo));
</script>

<template>
 <OrchardKitBlock class="or-sec or-people" :data-tone="data.tone">
  <div class="or-wrap">
   <OrchardHead :data="data" />
   <ul v-if="pictured.length" class="or-people__grid">
    <li v-for="person in pictured" :key="person.id" class="or-person" data-motion-item>
     <div class="or-person__photo">
      <TbImage v-if="person.index >= 0" :image="person.photo" :field="`people.${person.index}.photo`" ratio="4 / 5" sizes="(min-width: 1200px) 280px, 50vw" />
      <TbImage v-else :image="person.photo" ratio="4 / 5" sizes="(min-width: 1200px) 280px, 50vw" />
     </div>
     <h3 class="or-person__name">
      <TbText v-if="person.index >= 0 && canvas" :data="data" :field="`people.${person.index}.name`" />
      <a v-else-if="person.to" :href="person.to">{{ person.name }}</a>
      <template v-else>{{ person.name }}</template>
     </h3>
     <TbText v-if="person.index >= 0 && canvas" :data="data" :field="`people.${person.index}.role`" tag="p" class="or-person__role" />
     <p v-else-if="person.role" class="or-person__role">{{ person.role }}</p>
    </li>
   </ul>
   <ul v-if="named.length" class="or-people__rows">
    <li v-for="person in named" :key="person.id" class="or-term" data-look="row">
     <b class="or-term__t"><a v-if="person.to" :href="person.to">{{ person.name }}</a><template v-else>{{ person.name }}</template></b>
     <span v-if="person.role" class="or-term__d">{{ person.role }}</span>
    </li>
   </ul>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-people__grid { margin: clamp(32px, 5vw, 48px) 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px; }
 .or-person { position: relative; display: flex; flex-direction: column; gap: 4px; }
 .or-person__photo { aspect-ratio: 4 / 5; margin-bottom: 12px; overflow: hidden; border-radius: var(--radius-md); background: var(--color-sage); }
 .or-person__photo img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 25%; }
 .or-person__name { margin: 0; font-family: var(--font-display); font-size: calc(22 * var(--or-hu)); font-weight: var(--or-heading-strong); color: var(--color-ink); }
 .or-person__name a { color: inherit; text-decoration: none; }
 .or-person__name a::after { content: ''; position: absolute; inset: 0; }
 .or-person:hover .or-person__name a { text-decoration: underline; text-decoration-color: var(--color-honey); text-underline-offset: 4px; }
 .or-person__role { margin: 0; font-size: var(--text-sm); color: var(--color-muted); }

 .or-people__rows { margin: 40px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(4, 1fr); column-gap: 28px; border-top: 1px solid var(--color-line); }
 .or-people__rows a { color: inherit; text-decoration: none; }
 .or-people__rows a:hover { text-decoration: underline; text-decoration-color: var(--color-honey); }

 @media (max-width: 900px) {
  .or-people__grid,
  .or-people__rows { grid-template-columns: repeat(2, 1fr); gap: 20px; }
 }
</style>
