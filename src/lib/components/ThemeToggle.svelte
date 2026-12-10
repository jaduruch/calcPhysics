<script lang="ts">
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { themeDiscPath } from '#lib/visualization/theme-icon.ts';
  import { ui } from '#lib/i18n/runtime.ts';
  const morph = new Tween(0, { duration: 400, easing: cubicInOut });
  const discPath = $derived(themeDiscPath(morph.current));
  let reducedMotion = $state(false);
  let dark = $state(false);
  let ready = $state(false);
  onMount(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = motion.matches;
    const update = () => {
      const saved = document.documentElement.dataset.theme;
      dark = saved === 'dark' || (saved !== 'light' && system.matches);
      void morph.set(dark ? 1 : 0, { duration: !ready || reducedMotion ? 0 : 400 });
    };
    update();
    ready = true;
    const updateMotion = () => { reducedMotion = motion.matches; if (reducedMotion) void morph.set(dark ? 1 : 0, { duration: 0 }); };
    system.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { system.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); void morph.set(morph.current, { duration: 0 }); };
  });
  function toggle() {
    dark = !dark;
    void morph.set(dark ? 1 : 0, { duration: reducedMotion ? 0 : 400 });
    const theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('calcphysics-theme', theme); } catch {}
  }
</script>
<button data-ready={ready} class="theme-toggle" type="button" aria-label={ui.toggleDarkMode} aria-pressed={dark} title={ready ? (dark ? ui.switchToLight : ui.switchToDark) : ui.toggleDarkMode} disabled={!ready} onclick={toggle}>
  <svg viewBox="0 0 30 30" width="30" height="30" fill="none" aria-hidden="true">
    <path d={discPath} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
    <g class="sun-rays" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      {#each [0, 45, 90, 135, 180, 225, 270, 315] as angle}
        <path d="M15 1v3" transform={`rotate(${angle} 15 15)`} />
      {/each}
    </g>
  </svg>
</button>
