<script lang="ts">
  import type { PageData } from './$types';

  export let data: PageData;

  let viewMode: 'kanban' | 'list' = 'kanban';
  let searchQuery = '';
  let showCreateForm = false;
  let commentInputs: Record<string, string> = {};

  const columns = [
    { id: 'DRAFT', label: 'Draft' },
    { id: 'APPROVED', label: 'Approuvé' },
    { id: 'IN_PROGRESS', label: 'En cours' },
    { id: 'TESTING', label: 'En test QA' },
    { id: 'DONE', label: 'Terminé' },
  ] as const;

  let draft = {
    id: 'SPEC-001',
    theme: 'Général',
    title: '',
    summary: '',
    priority: 'P1_CORE',
    criteriaText: '',
  };

  async function saveNewSpec() {
    const acceptance_criteria = draft.criteriaText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const res = await fetch('/admin/specs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_spec',
        payload: {
          id: draft.id,
          theme: draft.theme,
          title: draft.title,
          summary: draft.summary,
          priority: draft.priority,
          acceptance_criteria: acceptance_criteria.length ? acceptance_criteria : ['Critère à préciser'],
        },
      }),
    });
    if (res.ok) {
      showCreateForm = false;
      location.reload();
    }
  }

  async function submitComment(specId: string, body: string) {
    if (!body.trim()) return;
    await fetch('/admin/specs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_comment',
        payload: { entity_id: specId, author: 'human', body: body.trim(), requires_human_validation: false },
      }),
    });
    location.reload();
  }

  $: filteredSpecs = (data.specs || []).filter(s => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      s.id.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.theme.toLowerCase().includes(q)
    );
  });
</script>

<div class="min-h-screen bg-neutral-950 text-neutral-100 p-4 md:p-8 font-sans">
  <header class="mb-6 border-b border-neutral-800 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div>
      <div class="flex items-center gap-3">
        <h1 class="text-xl font-semibold tracking-tight text-white">Spécifications (/admin/specs)</h1>
        <span class="text-xs font-mono px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
          DB locale liée
        </span>
      </div>
      <p class="text-sm text-neutral-400 mt-1">
        Spécifications produit synchronisées avec <code class="text-neutral-300">docs/specs/SPEC-*.md</code> et liées aux tests QA.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <div class="flex bg-neutral-900 p-1 rounded-lg border border-neutral-800">
        <button
          type="button"
          on:click={() => (viewMode = 'kanban')}
          class="px-3 py-1 text-xs rounded {viewMode === 'kanban' ? 'bg-neutral-800 text-white' : 'text-neutral-400'}"
        >
          Kanban
        </button>
        <button
          type="button"
          on:click={() => (viewMode = 'list')}
          class="px-3 py-1 text-xs rounded {viewMode === 'list' ? 'bg-neutral-800 text-white' : 'text-neutral-400'}"
        >
          Liste
        </button>
      </div>
      <a
        href="/admin/test"
        class="px-3 py-2 text-xs font-medium rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white"
      >
        Voir /admin/test
      </a>
      <button
        type="button"
        on:click={() => (showCreateForm = !showCreateForm)}
        class="px-3 py-2 text-xs font-medium rounded-lg bg-white text-neutral-950 hover:bg-neutral-200"
      >
        {showCreateForm ? 'Fermer' : '+ Nouvelle Spec'}
      </button>
    </div>
  </header>

  {#if showCreateForm}
    <section class="mb-6 bg-neutral-900/60 border border-neutral-800 rounded-xl p-5 space-y-3">
      <h2 class="text-sm font-semibold text-white">Ajouter une spécification en base locale</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input bind:value={draft.id} placeholder="ID (ex: SPEC-002)" class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm" />
        <input bind:value={draft.theme} placeholder="Thématique (ex: Paiements)" class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm" />
        <select bind:value={draft.priority} class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs">
          <option value="P0_BLOCKING">P0_BLOCKING</option>
          <option value="P1_CORE">P1_CORE</option>
          <option value="P2_NICE_TO_HAVE">P2_NICE_TO_HAVE</option>
        </select>
      </div>
      <input bind:value={draft.title} placeholder="Titre de la spécification" class="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm" />
      <textarea bind:value={draft.summary} rows="2" placeholder="Intent / Résumé fonctionnel" class="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm"></textarea>
      <textarea bind:value={draft.criteriaText} rows="3" placeholder="Critères d'acceptation (1 par ligne)" class="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs"></textarea>
      <div class="flex justify-end">
        <button type="button" on:click={saveNewSpec} class="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
          Enregistrer en base locale
        </button>
      </div>
    </section>
  {/if}

  <div class="mb-6">
    <input
      type="text"
      bind:value={searchQuery}
      placeholder="Rechercher une spec par ID, titre ou thématique..."
      class="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200"
    />
  </div>

  {#if viewMode === 'kanban'}
    <div class="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
      {#each columns as col}
        <div class="bg-neutral-900/40 border border-neutral-800 rounded-xl p-3 min-w-[240px]">
          <div class="flex items-center justify-between mb-3 pb-2 border-b border-neutral-800">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-neutral-400">{col.label}</h2>
            <span class="text-xs font-mono text-neutral-500">
              {filteredSpecs.filter(s => s.status === col.id).length}
            </span>
          </div>
          <div class="space-y-3">
            {#each filteredSpecs.filter(s => s.status === col.id) as spec}
              <article class="bg-neutral-950 border border-neutral-800 rounded-lg p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-mono text-neutral-400">{spec.id}</span>
                  <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-300">{spec.priority}</span>
                </div>
                <h3 class="text-sm font-medium text-white">{spec.title}</h3>
                <p class="text-xs text-neutral-400 line-clamp-2">{spec.summary}</p>
                <div class="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
                  <span class="text-neutral-500">{spec.theme}</span>
                  <a href="/admin/test?spec={spec.id}" class="text-neutral-300 hover:text-white underline">
                    Tests QA
                  </a>
                </div>
              </article>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="space-y-4">
      {#each filteredSpecs as spec}
        <article class="bg-neutral-900/40 border border-neutral-800 rounded-xl p-5 space-y-3">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-mono px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300">{spec.id}</span>
              <h3 class="text-base font-semibold text-white">{spec.title}</h3>
              <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{spec.status}</span>
            </div>
            <a href="/admin/test?spec={spec.id}" class="text-xs text-neutral-300 hover:text-white underline">
              Voir les Test Cases liés
            </a>
          </div>
          <p class="text-xs text-neutral-300">{spec.summary}</p>

          {#if spec.acceptance_criteria?.length}
            <ul class="list-disc list-inside text-xs text-neutral-400 space-y-1">
              {#each spec.acceptance_criteria as criterion}
                <li>{criterion}</li>
              {/each}
            </ul>
          {/if}

          <div class="pt-3 border-t border-neutral-800/80 space-y-2">
            {#each data.comments.filter(c => c.entity_id === spec.id) as comment}
              <div class="text-xs bg-neutral-950 border border-neutral-800 rounded p-2">
                <span class="font-mono text-[11px] text-neutral-400">{comment.author}</span>
                {#if comment.requires_human_validation && !comment.resolved}
                  <span class="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                    Validation humaine requise
                  </span>
                {/if}
                <p class="text-neutral-200 mt-1">{comment.body}</p>
              </div>
            {/each}
            <form class="flex gap-2" on:submit|preventDefault={() => submitComment(spec.id, commentInputs[spec.id] || '')}>
              <input
                bind:value={commentInputs[spec.id]}
                placeholder="Commentaire sur la spec ou réponse à l'IA..."
                class="flex-1 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1.5 text-xs text-neutral-200"
              />
              <button type="submit" class="px-3 py-1.5 text-xs rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200">
                Commenter
              </button>
            </form>
          </div>
        </article>
      {:else}
        <div class="text-center py-12 bg-neutral-900/30 border border-dashed border-neutral-800 rounded-xl text-sm text-neutral-500">
          Aucune spécification en base locale. Lancez <code class="text-neutral-300">/spec</code> ou ajoutez une spec ci-dessus.
        </div>
      {/each}
    </div>
  {/if}
</div>
