<script lang="ts">
import type { UserModel } from '@be/modules/user/model';
import api from '#lib/client/api.ts';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '#lib/components/ui/combobox/index.ts';

type Student = UserModel['Student'];

let {
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
} = $props();

let students = $state<Student[]>([]);
let loading = $state(true);
let filterQuery = $state('');

$effect(() => {
  let alive = true;
  api.users.students
    .get()
    .then(({ data }) => {
      if (!alive || !data) return;
      students = data.data;
      loading = false;
    })
    .catch(() => {
      if (alive) loading = false;
    });
  return () => {
    alive = false;
  };
});

const filteredStudents = $derived.by(() => {
  const needle = filterQuery.trim().toLowerCase();
  if (!needle) return students;
  return students.filter(
    (s) =>
      s.name.toLowerCase().includes(needle) ||
      String(s.nis ?? '').includes(needle),
  );
});
</script>

<Combobox
  {value}
  inputValue={value}
  onValueChange={(name) => {
    filterQuery = '';
    onChange(name ?? '');
  }}
  onInputValueChange={(next) => {
    filterQuery = next;
    onChange(next);
  }}
  {disabled}
>
  <ComboboxInput
    aria-label="Nama penjual"
    placeholder="Cari nama atau NIS…"
    showClear
    onClear={() => {
      filterQuery = '';
      onChange('');
    }}
    class="h-11 w-full rounded-xl border-2"
  />
  <ComboboxContent>
    <ComboboxList>
      {#each filteredStudents as student (student.id)}
        <ComboboxItem value={student.name} label={student.name}>
          <span class="truncate font-semibold">{student.name}</span>
          <span class="text-muted-foreground ml-auto text-xs font-medium">
            {student.nis}
          </span>
        </ComboboxItem>
      {/each}
    </ComboboxList>
    <ComboboxEmpty>
      {loading
        ? 'Memuat siswa…'
        : 'Tidak ada siswa cocok. Nama tetap bisa diketik.'}
    </ComboboxEmpty>
  </ComboboxContent>
</Combobox>
