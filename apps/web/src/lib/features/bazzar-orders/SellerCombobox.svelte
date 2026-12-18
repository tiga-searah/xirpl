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
  students: studentsProp,
  loadingStudents: loadingStudentsProp = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  students?: Student[];
  loadingStudents?: boolean;
} = $props();

let fetchedStudents = $state<Student[]>([]);
let fetchingStudents = $state(false);
let filterQuery = $state('');

const students = $derived(studentsProp ?? fetchedStudents);
const loading = $derived(
  studentsProp === undefined ? fetchingStudents : loadingStudentsProp,
);

$effect(() => {
  if (studentsProp !== undefined) return;
  let alive = true;
  fetchingStudents = true;
  api.users.students
    .get()
    .then(({ data }) => {
      if (!alive) return;
      if (data) fetchedStudents = data.data;
      fetchingStudents = false;
    })
    .catch(() => {
      if (alive) fetchingStudents = false;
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
    placeholder="Cari nama atau NIS"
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
          <span class="text-muted-foreground ml-auto text-xs font-medium tabular-nums">
            {student.nis}
          </span>
        </ComboboxItem>
      {/each}
    </ComboboxList>
    <ComboboxEmpty>
      {loading
        ? 'Memuat siswa'
        : 'Tidak ada siswa cocok. Nama tetap bisa diketik.'}
    </ComboboxEmpty>
  </ComboboxContent>
</Combobox>
