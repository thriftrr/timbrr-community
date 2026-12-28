<script setup>
 // The water line: a soft double wave along a section's bottom edge, filled
 // with the next section's ground, so one band runs into the next like a
 // pond's edge. `to` is paper, soft or spring.
 defineProps({ to: { type: String, default: 'paper' }, flip: { type: Boolean, default: false } });
</script>

<template>
 <div class="lj-wave" :data-to="to" :class="{ 'lj-wave--flip': flip }" aria-hidden="true">
  <svg viewBox="0 0 1440 64" preserveAspectRatio="none">
   <path class="lj-wave__back" d="M0 34c120-18 240-26 360-16s240 34 360 30 240-34 360-38 240 14 360 22v32H0z" />
   <path class="lj-wave__front" d="M0 44c160-20 300-22 440-8s260 26 400 18 280-30 400-30 140 10 200 16v24H0z" />
  </svg>
 </div>
</template>
