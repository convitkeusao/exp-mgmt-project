import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  SectionList,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, Pencil, Plus, Tag, Trash2, X } from 'lucide-react-native';
import { Body, Caption, Subtitle, Title } from '@shared/components/Typography';
import {
  COLOR_OPTIONS,
  DEFAULT_COLOR,
  DEFAULT_ICON,
  ICON_KEYS,
  ICON_MAP,
} from '@shared/constants/palette';
import {
  createCategory,
  deleteCategory,
  listCategories,
  listCategoryGroups,
  updateCategory,
} from './api/categoriesRepository';
import type { Category, CategoryGroup } from './types';

type Section = {
  title: string;
  groupId: string;
  data: Category[];
};

export function CategoriesScreen() {
  const navigation = useNavigation();
  const isDark = useColorScheme() === 'dark';

  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState<string>('');
  const [icon, setIcon] = useState<string>(DEFAULT_ICON);
  const [color, setColor] = useState<string>(DEFAULT_COLOR);
  const [submitting, setSubmitting] = useState(false);

  const selectableGroups = useMemo(
    () => groups.filter(group => !group.isSystem),
    [groups],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [groupList, categoryList] = await Promise.all([
        listCategoryGroups(),
        listCategories(),
      ]);
      setGroups(groupList);
      setCategories(categoryList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sections: Section[] = useMemo(
    () =>
      groups.map(group => ({
        title: group.name,
        groupId: group.id,
        data: categories.filter(category => category.groupId === group.id),
      })),
    [groups, categories],
  );

  const resetForm = () => {
    setEditingCategory(null);
    setName('');
    setGroupId(selectableGroups[0]?.id ?? '');
    setIcon(DEFAULT_ICON);
    setColor(DEFAULT_COLOR);
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (category: Category) => {
    if (category.isSystem) return;
    setEditingCategory(category);
    setName(category.name);
    setGroupId(category.groupId);
    setIcon(category.icon);
    setColor(category.color);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = async () => {
    if (!name.trim() || !groupId) return;

    setSubmitting(true);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: name.trim(),
          groupId,
          icon,
          color,
        });
      } else {
        await createCategory({ name: name.trim(), groupId, icon, color });
      }
      closeForm();
      await load();
    } catch (error) {
      console.error('Lỗi lưu nhãn:', error);
      const message = error instanceof Error ? error.message : '';
      if (message.includes('UNIQUE constraint failed')) {
        Alert.alert('Nhãn đã tồn tại', 'Đổi sang tên khác cho nhãn này.');
      } else {
        Alert.alert('Lỗi', 'Không thể lưu nhãn, thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (category: Category) => {
    Alert.alert('Xoá nhãn?', `Xoá "${category.name}"?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            const result = await deleteCategory(category.id);
            if (result === 'archived') {
              Alert.alert(
                'Đã ẩn nhãn',
                'Nhãn này đã có giao dịch/hạn mức nên không xoá hẳn được — đã ẩn khỏi danh sách thay vì xoá.',
              );
            }
            await load();
          } catch (error) {
            console.error('Lỗi xoá nhãn:', error);
            Alert.alert('Lỗi', 'Không thể xoá nhãn.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pt-2">
        <View className="flex-row items-center gap-2">
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full"
            onPress={() => navigation.goBack()}
            hitSlop={8}
          >
            <ChevronLeft
              size={24}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </Pressable>
          <Title>Nhãn chi tiêu</Title>
        </View>
        <Pressable
          className="h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
          onPress={() => (formOpen ? closeForm() : openCreateForm())}
        >
          {formOpen ? (
            <X
              size={22}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
          ) : (
            <Plus
              size={22}
              strokeWidth={2.5}
              color={isDark ? '#ffffff' : '#000000'}
            />
          )}
        </Pressable>
      </View>

      {formOpen && (
        <View className="mx-4 mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <Caption>{editingCategory ? 'Sửa nhãn' : 'Tạo nhãn mới'}</Caption>

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="VD: Xem phim"
            placeholderTextColor="#a3a3a3"
            maxLength={50}
            className="mt-2 rounded-lg border border-neutral-300 px-3 py-2 font-lato-regular text-black dark:border-neutral-700 dark:text-white"
          />

          <Caption className="mt-3">Nhóm</Caption>
          <View className="mt-1 flex-row flex-wrap gap-2">
            {selectableGroups.map(group => (
              <Pressable
                key={group.id}
                onPress={() => setGroupId(group.id)}
                className={`rounded-full border px-3 py-1.5 ${
                  groupId === group.id
                    ? 'border-teal-600 bg-teal-600'
                    : 'border-neutral-300 dark:border-neutral-700'
                }`}
              >
                <Body
                  className={groupId === group.id ? 'text-white' : undefined}
                >
                  {group.name}
                </Body>
              </Pressable>
            ))}
          </View>

          <Caption className="mt-3">Icon</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              {ICON_KEYS.map(key => {
                const Icon = ICON_MAP[key];
                return (
                  <Pressable
                    key={key}
                    onPress={() => setIcon(key)}
                    className={`h-10 w-10 items-center justify-center rounded-full border-2 ${
                      icon === key ? 'border-teal-600' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  >
                    <Icon size={20} strokeWidth={2.5} color="#ffffff" />
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Caption className="mt-3">Màu</Caption>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-1"
          >
            <View className="flex-row gap-2">
              {COLOR_OPTIONS.map(hex => (
                <Pressable
                  key={hex}
                  onPress={() => setColor(hex)}
                  className={`h-8 w-8 rounded-full border-2 ${
                    color === hex ? 'border-teal-600' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </View>
          </ScrollView>

          <Pressable
            className="mt-4 items-center rounded-lg bg-teal-600 py-2.5"
            onPress={handleSubmit}
            disabled={submitting || !name.trim() || !groupId}
          >
            <Body className="font-lato-bold text-white">
              {submitting
                ? 'Đang lưu...'
                : editingCategory
                ? 'Lưu'
                : 'Tạo nhãn'}
            </Body>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          contentContainerClassName="px-4 py-4"
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Subtitle className="mb-2 mt-4">{section.title}</Subtitle>
          )}
          renderItem={({ item }) => {
            const Icon = ICON_MAP[item.icon] ?? Tag;
            return (
              <View className="mb-2 flex-row items-center rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                <View
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.color }}
                >
                  <Icon size={20} strokeWidth={2.5} color="#ffffff" />
                </View>
                <View className="ml-3 flex-1">
                  <Body className="font-lato-bold">{item.name}</Body>
                  {item.isSystem && <Caption>Nhãn hệ thống</Caption>}
                </View>
                {!item.isSystem && (
                  <>
                    <Pressable
                      className="p-2"
                      onPress={() => openEditForm(item)}
                    >
                      <Pencil
                        size={20}
                        strokeWidth={2.5}
                        color={isDark ? '#ffffff' : '#000000'}
                      />
                    </Pressable>
                    <Pressable
                      className="p-2"
                      onPress={() => handleDelete(item)}
                    >
                      <Trash2 size={20} strokeWidth={2.5} color="#EF4444" />
                    </Pressable>
                  </>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
