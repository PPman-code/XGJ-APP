export type TeacherPickerOption = { id: string; name: string; avatar?: string };

export type TeacherOrganization = {
  id: string;
  label: string;
  children?: readonly TeacherOrganization[];
  teachers?: readonly TeacherPickerOption[];
};

export function getOrganizationTeachers(node: TeacherOrganization, path: readonly TeacherOrganization[] = []): (TeacherPickerOption & { organizationPath: readonly TeacherOrganization[] })[] {
  return [
    ...(node.teachers ?? []).map(teacher => ({ ...teacher, organizationPath: path })),
    ...(node.children ?? []).flatMap(child => getOrganizationTeachers(child, [...path, child])),
  ];
}
