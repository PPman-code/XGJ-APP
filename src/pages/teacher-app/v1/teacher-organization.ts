export type TeacherPickerOption = { id: string; name: string; avatar?: string };

export type TeacherOrganization = {
  id: string;
  label: string;
  children?: readonly TeacherOrganization[];
  teachers?: readonly TeacherPickerOption[];
};

/**
 * 这个架构下的所有老师，含各级下级架构。
 * 组织架构列表里那一行报的是「整个文件夹里有几个人」——教研组自己两位、下面三个小组各有人，都算进去。
 */
export function getOrganizationTeacherCount(node: TeacherOrganization): number {
  return (node.teachers ?? []).length
    + (node.children ?? []).reduce((total, child) => total + getOrganizationTeacherCount(child), 0);
}

export function getOrganizationTeachers(node: TeacherOrganization, path: readonly TeacherOrganization[] = []): (TeacherPickerOption & { organizationPath: readonly TeacherOrganization[] })[] {
  return [
    ...(node.teachers ?? []).map(teacher => ({ ...teacher, organizationPath: path })),
    ...(node.children ?? []).flatMap(child => getOrganizationTeachers(child, [...path, child])),
  ];
}
