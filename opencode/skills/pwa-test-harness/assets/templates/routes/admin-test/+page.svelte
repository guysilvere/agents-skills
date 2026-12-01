<script lang="ts">
  import type { PageData } from './$types';

  export let data: PageData;

  type StepStatus = 'PENDING' | 'PASS' | 'FAIL' | 'NOT_APPLICABLE';

  let searchQuery = '';
  let filterPriority = 'all';
  let filterVerdict = 'all';
  let filterSpec = data.specFilter || 'all';
  let showCreateForm = false;

  // Formulaire de création d'un Test Case lié à <projet>.local.db
  let draft = {
    id: 'TC-NEW-01',
    suite_id: 'general',
    spec_id: '',
    title: '',
    purpose: '',
    category: 'nominal',
    severity: 'critical',
    test_level: 'e2e',
    requirement_id: 'REQ-01',
    actor: 'user@projet.test',
    preconditions: 'Utilisateur connecté, base locale initialisée.',
    steps: [{ step: 1, action: '', expected: '' }],
  };

  function addDraftStep() {
    draft.steps = [...draft.steps, { step: draft.steps.length + 1, action: '', expected: '' }];
  }

  function removeDraftStep(index: number) {
    draft.steps = draft.steps
      .filter((_, i) => i !== index)
      .map((s, idx) => ({ ...s, step: idx + 1 }));
  }

  async function saveNewScenario() {
    const res = await fetch('/admin/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_scenario', payload: draft }),
    });
    if (res.ok) {
      showCreateForm = false;
      location.reload();
    }
  }

  async function updateStepStatus(
    scenarioId: string,
    stepsResults: Array<{ step: number; status: StepStatus; note?: string; issueUrl?: string }>,
    stepNumber: number,
    nextStatus: StepStatus,
    note?: string,
    issueUrl?: string
  ) {
    const updated = stepsResults.map(r =>
      r.step === stepNumber
        ? { ...r, status: nextStatus, note: note ?? r.note ?? '', issueUrl: issueUrl ?? r.issueUrl ?? '' }
        : r
    );
    await fetch('/admin/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'record_step_status',
        payload: {
          run_id: data.activeRun?.id ?? 'local-run',
          scenario_id: scenarioId,
          steps_results: updated,
        },
      }),
    });
    location.reload();
  }

  async function submitComment(scenarioId: string, body: string) {
    if (!body.trim()) return;
    await fetch('/admin/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_comment',
        payload: { entity_id: scenarioId, author: 'human', body: body.trim(), requires_human_validation: false },
      }),
    });
    location.reload();
  }

  $: filteredScenarios = (data.scenarios || []).filter(sc => {
    const q = searchQuery.toLowerCase();
    const matchQ =
      !q ||
      sc.id.toLowerCase().includes(q) ||
      sc.title.toLowerCase().includes(q) ||
      sc.purpose.toLowerCase().includes(q);
    const matchP = filterPriority === 'all' || sc.severity === filterPriority;
    const matchV = filterVerdict === 'all' || sc.verdict === filterVerdict;
    const matchS = filterSpec === 'all' || sc.spec_id === filterSpec;
    return matchQ && matchP && matchV && matchS;
  });

  $: p0Total = (data.scenarios || []).filter(s => s.severity === 'critical').length;
  $: p0Passed = (data.scenarios || []).filter(s => s.severity === 'critical' && s.verdict === 'passed').length;
  $: p1Total = (data.scenarios || []).filter(s => s.severity === 'major').length;
  $: p1Passed = (data.scenarios || []).filter(s => s.severity === 'major' && s.verdict === 'passed').length;

  let commentInputs: Record<string, string> = {};
</script>

<div class="min-h-screen bg-neutral-950 text-neutral-100 p-4 md:p-8 font-sans">
  <header class="mb-6 border-b border-neutral-800 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div>
      <div class="flex items-center gap-3">
        <h1 class="text-xl font-semibold tracking-tight text-white">Banc de Tests QA (/admin/test)</h1>
        <span class="text-xs font-mono px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
          DB locale liée
        </span>
      </div>
      <p class="text-sm text-neutral-400 mt-1">
        Test Cases structurés (Purpose + étapes numérotées) synchronisés avec Markdown et lisibles par l'IA.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <a
        href="/admin/specs"
        class="px-3 py-2 text-xs font-medium rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white"
      >
        Voir /admin/specs
      </a>
      <button
        type="button"
        on:click={() => (showCreateForm = !showCreateForm)}
        class="px-3 py-2 text-xs font-medium rounded-lg bg-white text-neutral-950 hover:bg-neutral-200"
      >
        {showCreateForm ? 'Fermer le formulaire' : '+ Nouveau Test Case'}
      </button>
    </div>
  </header>

  <!-- Bandeau métriques QA -->
  <section class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
    <div class="bg-neutral-900/70 border border-neutral-800 rounded-lg p-3">
      <div class="text-xs text-neutral-400">P0_BLOCKING</div>
      <div class="text-lg font-semibold text-white mt-0.5">{p0Passed} / {p0Total}</div>
    </div>
    <div class="bg-neutral-900/70 border border-neutral-800 rounded-lg p-3">
      <div class="text-xs text-neutral-400">P1_CORE</div>
      <div class="text-lg font-semibold text-white mt-0.5">{p1Passed} / {p1Total}</div>
    </div>
    <div class="bg-neutral-900/70 border border-neutral-800 rounded-lg p-3">
      <div class="text-xs text-neutral-400">Total Test Cases</div>
      <div class="text-lg font-semibold text-white mt-0.5">{data.scenarios.length}</div>
    </div>
    <div class="bg-neutral-900/70 border border-neutral-800 rounded-lg p-3">
      <div class="text-xs text-neutral-400">Campagne active</div>
      <div class="text-xs font-mono text-neutral-300 mt-1 truncate">
        {data.activeRun ? data.activeRun.version_git : 'local (non archivé)'}
      </div>
    </div>
  </section>

  <!-- Formulaire de rédaction d'un Test Case -->
  {#if showCreateForm}
    <section class="mb-8 bg-neutral-900/60 border border-neutral-800 rounded-xl p-5 space-y-4">
      <h2 class="text-sm font-semibold text-white">Rédiger un nouveau Test Case</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input bind:value={draft.id} placeholder="ID (ex: TC-PAY-01)" class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm" />
        <input bind:value={draft.title} placeholder="Titre orienté action" class="md:col-span-2 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm" />
      </div>
      <textarea
        bind:value={draft.purpose}
        rows="2"
        placeholder="Purpose : objectif métier ou sécurité vérifié par ce test case..."
        class="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm"
      ></textarea>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <select bind:value={draft.category} class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs">
          <option value="nominal">nominal</option>
          <option value="alternatif">alternatif</option>
          <option value="limite">limite</option>
          <option value="securite">securite</option>
          <option value="pwa-offline">pwa-offline</option>
        </select>
        <select bind:value={draft.severity} class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs">
          <option value="critical">P0_BLOCKING</option>
          <option value="major">P1_CORE</option>
          <option value="minor">P2_NICE_TO_HAVE</option>
        </select>
        <input bind:value={draft.actor} placeholder="Acteur (docs/credentials.md)" class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs" />
        <input bind:value={draft.preconditions} placeholder="Préconditions" class="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs" />
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-neutral-300">Étapes numérotées</span>
          <button type="button" on:click={addDraftStep} class="text-xs px-2.5 py-1 rounded bg-neutral-800 text-neutral-200 hover:bg-neutral-700">
            + Ajouter une étape
          </button>
        </div>
        {#each draft.steps as step, idx}
          <div class="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
            <span class="md:col-span-1 text-xs font-mono text-neutral-400 pt-2">#{step.step}</span>
            <input bind:value={step.action} placeholder="Étape à suivre" class="md:col-span-5 bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs" />
            <input bind:value={step.expected} placeholder="Résultat espéré" class="md:col-span-5 bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs" />
            <button type="button" on:click={() => removeDraftStep(idx)} class="md:col-span-1 text-xs text-rose-400 py-1.5 hover:underline">
              Suppr.
            </button>
          </div>
        {/each}
      </div>

      <div class="flex justify-end">
        <button type="button" on:click={saveNewScenario} class="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
          Enregistrer en base locale
        </button>
      </div>
    </section>
  {/if}

  <!-- Filtres -->
  <div class="mb-6 flex flex-col md:flex-row gap-3">
    <input
      type="text"
      bind:value={searchQuery}
      placeholder="Filtrer par ID, titre ou Purpose..."
      class="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200"
    />
    <select bind:value={filterPriority} class="bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-300">
      <option value="all">Toutes priorités</option>
      <option value="critical">P0_BLOCKING</option>
      <option value="major">P1_CORE</option>
      <option value="minor">P2_NICE_TO_HAVE</option>
    </select>
    <select bind:value={filterVerdict} class="bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-300">
      <option value="all">Tous verdicts</option>
      <option value="passed">PASS</option>
      <option value="failed">FAIL</option>
      <option value="not_applicable">NOT APPLICABLE</option>
      <option value="pending">PENDING</option>
    </select>
  </div>

  <!-- Liste des Test Cases -->
  <div class="space-y-6">
    {#each filteredScenarios as sc}
      <article class="bg-neutral-900/40 border border-neutral-800 rounded-xl p-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-neutral-200">{sc.id}</span>
            <h3 class="text-base font-semibold text-white">{sc.title}</h3>
            <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{sc.category}</span>
          </div>
          <span
            class="text-xs font-mono px-2.5 py-1 rounded border self-start {sc.verdict === 'passed'
              ? 'border-emerald-800 bg-emerald-950/60 text-emerald-400'
              : sc.verdict === 'failed'
                ? 'border-rose-800 bg-rose-950/60 text-rose-400'
                : sc.verdict === 'not_applicable'
                  ? 'border-amber-800 bg-amber-950/50 text-amber-300'
                  : 'border-neutral-700 bg-neutral-900 text-neutral-400'}"
          >
            {sc.verdict.toUpperCase().replace('_', ' ')}
          </span>
        </div>

        <div class="mt-3 space-y-1 text-xs text-neutral-300">
          <p><strong class="text-neutral-100">Purpose :</strong> {sc.purpose}</p>
          <p class="text-neutral-400">
            <strong class="text-neutral-300">Acteur :</strong> {sc.actor} ·
            <strong class="text-neutral-300">Préconditions :</strong> {sc.preconditions}
          </p>
        </div>

        <!-- Tableau numéroté 4 colonnes -->
        <div class="mt-4 overflow-x-auto border border-neutral-800 rounded-lg">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-neutral-900/90 text-neutral-400 uppercase tracking-wider text-[11px] border-b border-neutral-800">
                <th class="py-2.5 px-3 w-12 text-center">#</th>
                <th class="py-2.5 px-3">Étape à suivre</th>
                <th class="py-2.5 px-3">Résultat espéré</th>
                <th class="py-2.5 px-3 w-52 text-center">Statut</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-800/80">
              {#each sc.steps as step}
                {@const res = sc.stepResults.find(r => r.step === step.step) ?? { step: step.step, status: 'PENDING', note: '' }}
                <tr class="hover:bg-neutral-900/30 align-top">
                  <td class="py-2.5 px-3 text-center font-mono text-neutral-400">{step.step}</td>
                  <td class="py-2.5 px-3 text-neutral-200">{step.action}</td>
                  <td class="py-2.5 px-3 text-neutral-300">{step.expected}</td>
                  <td class="py-2.5 px-3">
                    <div class="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        on:click={() => updateStepStatus(sc.id, sc.stepResults, step.step, 'PASS')}
                        class="px-2 py-1 rounded text-[11px] font-medium border {res.status === 'PASS' ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-emerald-400'}"
                      >
                        PASS
                      </button>
                      <button
                        type="button"
                        on:click={() => updateStepStatus(sc.id, sc.stepResults, step.step, 'FAIL')}
                        class="px-2 py-1 rounded text-[11px] font-medium border {res.status === 'FAIL' ? 'bg-rose-600 border-rose-500 text-white' : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-rose-400'}"
                      >
                        FAIL
                      </button>
                      <button
                        type="button"
                        on:click={() => updateStepStatus(sc.id, sc.stepResults, step.step, 'NOT_APPLICABLE')}
                        class="px-2 py-1 rounded text-[11px] font-medium border {res.status === 'NOT_APPLICABLE' ? 'bg-amber-600 border-amber-500 text-white' : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-amber-300'}"
                      >
                        N/A
                      </button>
                    </div>
                    {#if res.status === 'FAIL' || res.status === 'NOT_APPLICABLE'}
                      <p class="mt-1.5 text-[11px] text-neutral-400">
                        {res.note || (res.status === 'FAIL' ? 'Ajouter observé + lien Issue GitHub en commentaire.' : 'Motif N/A obligatoire en commentaire.')}
                      </p>
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>

        <!-- Fil de commentaires Humain ↔ IA -->
        <div class="mt-4 pt-3 border-t border-neutral-800/80 space-y-2">
          {#each data.comments.filter(c => c.entity_id === sc.id) as comment}
            <div class="text-xs bg-neutral-950 border border-neutral-800 rounded p-2.5 flex items-start justify-between gap-2">
              <div>
                <span class="font-mono text-[11px] text-neutral-400">{comment.author}</span>
                {#if comment.requires_human_validation && !comment.resolved}
                  <span class="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                    Validation humaine requise
                  </span>
                {/if}
                <p class="text-neutral-200 mt-1">{comment.body}</p>
              </div>
            </div>
          {/each}

          <form
            class="flex gap-2"
            on:submit|preventDefault={() => submitComment(sc.id, commentInputs[sc.id] || '')}
          >
            <input
              bind:value={commentInputs[sc.id]}
              placeholder="Ajouter un commentaire QA, motif N/A ou retour pour l'IA..."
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
        Aucun Test Case en base locale. Lancez <code class="text-neutral-300">/test-plan SPEC-XXX</code> ou créez un Test Case ci-dessus.
      </div>
    {/each}
  </div>
</div>
