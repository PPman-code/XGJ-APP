import { useEffect, useRef, useState, type Ref } from 'react';
import { ImageCropPage } from '../../../components/ImageCropPage';
import { Avatar } from '../../../components/ui/Avatar';
import { Cell, CellGroup } from '../../../components/ui/Cell';
import { Dialog } from '../../../components/ui/Dialog';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/useToast';
import { AppPage } from './AppPage';
import { maskPhone } from './login-demo';

export const appProfileDefaultAvatar = `${import.meta.env.BASE_URL}icons/teacher-app/profile-avatar.png`;

export function AppProfilePage({ name, photo, phone, schoolName, schoolRowRef, preview, onBack, onChangeName, onChangePhoto, onManagePhone, onSelectSchool }: {
  name: string;
  photo: string;
  phone: string;
  schoolName: string;
  schoolRowRef: Ref<HTMLButtonElement>;
  preview: boolean;
  onBack: () => void;
  onChangeName: (name: string) => void;
  onChangePhoto: (photo: string) => void;
  onManagePhone: () => void;
  onSelectSchool: () => void;
}) {
  const { showToast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const avatarRow = useRef<HTMLButtonElement>(null);
  const restoreAvatarFocus = useRef(false);
  const nicknameRow = useRef<HTMLButtonElement>(null);
  const [nickname, setNickname] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);

  useEffect(() => {
    if (!cropSource && restoreAvatarFocus.current) {
      avatarRow.current?.focus({ preventScroll: true });
      restoreAvatarFocus.current = false;
    }
    return () => { if (cropSource) URL.revokeObjectURL(cropSource); };
  }, [cropSource]);

  function closeCrop() {
    restoreAvatarFocus.current = true;
    setCropSource(null);
  }

  function saveNickname() {
    const next = nickname?.trim();
    if (!next) {
      showToast({ message: '请输入昵称' });
      return;
    }
    onChangeName(next);
    setNickname(null);
    showToast({ message: '昵称已更新', type: 'success' });
  }

  if (cropSource) {
    return <ImageCropPage src={cropSource} preview={preview} onCancel={closeCrop} onComplete={image => {
      onChangePhoto(image);
      closeCrop();
      showToast({ message: '头像已更新', type: 'success' });
    }} />;
  }

  return (
    <AppPage title="个人资料" preview={preview} background="transparent" backLabel="返回我的" onBack={onBack} className="app-personal-profile">
      <CellGroup variant="block" label="个人信息">
        <Cell label="头像" arrow value={<Avatar name={name} identity={schoolName} src={photo} className="app-profile-avatar" />}
          buttonRef={avatarRow} onClick={() => fileInput.current?.click()} />
        <Cell label="昵称" arrow value={name} buttonRef={nicknameRow} onClick={() => setNickname(name)} />
        <Cell label="手机号" arrow value={phone ? maskPhone(phone) : '未绑定'} onClick={onManagePhone} />
        <Cell label="所属学校" arrow value={schoolName || '—'} buttonRef={schoolRowRef} onClick={onSelectSchool} />
      </CellGroup>
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) setCropSource(URL.createObjectURL(file));
      }} />
      <Dialog
        open={nickname !== null}
        onOpenChange={open => { if (!open) setNickname(null); }}
        title="修改昵称"
        finalFocus={nicknameRow}
        actions={[{ label: '取消' }, { label: '保存', onSelect: saveNickname, closeOnSelect: false }]}
      >
        <Input label="昵称" layout="external" hideLabel value={nickname ?? ''} onValueChange={setNickname} />
      </Dialog>
    </AppPage>
  );
}
