import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, } from 'react-native';

const courses = ['Starter', 'Main Course', 'Dessert'] as const;

type Course = (typeof courses)[number];
type Page = 'add' | 'menu';

type MenuItem = {
  id: string;
  name: string;
  course: Course;
  description: string;
  price: number;
};

type FormField = 'name' | 'course' | 'description' | 'price';
type FormErrors = Partial<Record<FormField, string>>;

type FieldProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  onBlur: () => void;
  error?: string;
  maxLength?: number;
  multiline?: boolean;
  returnKeyType?: 'next' | 'done';
};

const panel = {
  backgroundColor: '#fffdf9',
  borderWidth: 1,
  borderColor: '#e8e2d7',
};

const field = {
  backgroundColor: '#fbfaf6',
  borderWidth: 1,
  borderColor: '#dddcd2',
  borderRadius: 10,
};

const center = {
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

const muted = {
  color: '#748078',
  fontSize: 14,
  lineHeight: 20,
};

function Field({
  label,
  value,
  placeholder,
  onChangeText,
  onBlur,
  error,
  maxLength,
  multiline = false,
  returnKeyType,
}: FieldProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label.replace(' *', '')}
        accessibilityHint={error}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor="#89928b"
        multiline={multiline}
        maxLength={maxLength}
        textAlignVertical={multiline ? 'top' : 'center'}
        returnKeyType={returnKeyType}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{error}</Text> : null}
    </>
  );
}

function Button({
  label,
  onPress,
  outline = false,
}: {
  label: string;
  onPress: () => void;
  outline?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [outline ? styles.addAnother : styles.primaryButton, pressed && styles.pressed]}
    >
      <Text style={outline ? styles.addAnotherText : styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [page, setPage] = useState<Page>('add');
  const [name, setName] = useState('');
  const [course, setCourse] = useState<Course | ''>('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<Course | 'All'>('All');
  const [feedback, setFeedback] = useState({ text: '', isError: false });
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  const clearFeedback = () => setFeedback({ text: '', isError: false });
  const getFieldError = (fieldName: FormField, value: string) => {
    if (fieldName === 'name') {
      if (!value.trim()) return 'Enter a dish name.';
      if (value.trim().length > 60) return 'Dish names can be up to 60 characters.';
    }

    if (fieldName === 'course' && !value) return 'Choose a course.';

    if (fieldName === 'description' && value.trim().length > 240) {
      return 'Descriptions can be up to 240 characters.';
    }

    if (fieldName === 'price') {
      if (!value.trim()) return 'Enter a price in rands.';
      if (!/^\d+(?:[.,]\d{1,2})?$/.test(value.trim())) {
        return 'Use a valid amount with up to 2 decimals, e.g. 85.50.';
      }

      const amount = Number(value.trim().replace(',', '.'));
      if (!Number.isFinite(amount) || amount <= 0) return 'Price must be greater than R0.00.';
    }

    return undefined;
  };

  const validateOnBlur = (fieldName: FormField, value: string) => {
    const error = getFieldError(fieldName, value);
    setFormErrors((current) => {
      const next = { ...current };
      if (error) next[fieldName] = error;
      else delete next[fieldName];
      return next;
    });
  };

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const filteredItems = items.filter((item) => {
    const matchesCourse = selectedCourse === 'All' || item.course === selectedCourse;
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLocaleLowerCase().includes(normalizedSearch) ||
      item.description.toLocaleLowerCase().includes(normalizedSearch);

    return matchesCourse && matchesSearch;
  });
  const menuGroups = courses
    .map((menuCourse) => ({
      course: menuCourse,
      items: filteredItems.filter((item) => item.course === menuCourse),
    }))
    .filter((group) => group.items.length > 0);

  const updateField =
    (fieldName: FormField, setValue: (value: string) => void) => (value: string) => {
      setValue(value);
      clearFeedback();
      if (formErrors[fieldName]) validateOnBlur(fieldName, value);
    };

  const addItem = () => {
    const dishName = name.trim();
    const normalizedPrice = price.trim().replace(',', '.');
    const amount = Number(normalizedPrice);
    const nextErrors: FormErrors = {};
    const nameError = getFieldError('name', name);
    const courseError = getFieldError('course', course);
    const descriptionError = getFieldError('description', description);
    const priceError = getFieldError('price', price);

    if (nameError) nextErrors.name = nameError;
    if (courseError) nextErrors.course = courseError;
    if (descriptionError) nextErrors.description = descriptionError;
    if (priceError) nextErrors.price = priceError;

    if (Object.keys(nextErrors).length > 0 || !course) {
      setFormErrors(nextErrors);
      setFeedback({
        text: 'Please fix the highlighted fields and try again.',
        isError: true,
      });
      return;
    }

    setFormErrors({});
    setItems((currentItems) => [
      {
        id: `${Date.now()}-${currentItems.length}`,
        name: dishName,
        course,
        description: description.trim(),
        price: amount,
      },
      ...currentItems,
    ]);

    setName('');
    setCourse('');
    setDescription('');
    setPrice('');
    setFormErrors({});
    setSearchQuery('');
    setSelectedCourse('All');
    setFeedback({
      text: `${dishName} has been added to your menu.`,
      isError: false,
    });
  };

  const isAddPage = page === 'add';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>A TASTE OF SOMETHING SPECIAL</Text>
          <Text style={styles.brand}>Christoffel's Dining</Text>
          <Text style={styles.tagline}>Your menu, thoughtfully curated.</Text>
        </View>

        <View style={styles.navigation}>
          {(['add', 'menu'] as const).map((tab) => {
            const selected = page === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setPage(tab)}
                style={({ pressed }) => [styles.navButton, selected && styles.navSelected, pressed && styles.pressed]}
              >
                <Text style={[styles.navText, selected && styles.navTextSelected]}>
                  {tab === 'add' ? '＋  Add dish' : `Menu  (${items.length})`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isAddPage ? (
          <View style={styles.card}>
            <Text style={styles.heading}>Create a menu item</Text>
            <Text style={styles.hint}>Name, course and price are required.</Text>

            <Field
              label="Dish name *"
              value={name}
              onChangeText={updateField('name', setName)}
              onBlur={() => validateOnBlur('name', name)}
              error={formErrors.name}
              placeholder="e.g. Cape Malay curry"
              maxLength={60}
              returnKeyType="next"
            />

            <Text style={styles.label}>Course *</Text>
            <View style={[styles.courses, formErrors.course && styles.courseGroupError]}>
              {courses.map((option) => {
                const selected = course === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setCourse(option);
                      clearFeedback();
                      validateOnBlur('course', option);
                    }}
                    style={[styles.course, selected && styles.courseSelected]}
                  >
                    <Text style={[styles.courseText, selected && styles.courseTextSelected]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
            {formErrors.course ? (
              <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{formErrors.course}</Text>
            ) : null}

            <Field
              label="Description"
              value={description}
              onChangeText={updateField('description', setDescription)}
              onBlur={() => validateOnBlur('description', description)}
              error={formErrors.description}
              placeholder="Tell guests what makes it special"
              maxLength={240}
              multiline
            />
            <Text style={styles.characterCount}>{description.length}/240 characters</Text>

            <Text style={styles.label}>Price in rands (R) *</Text>
            <View style={[styles.priceBox, formErrors.price && styles.inputError]}>
              <Text style={styles.rand}>R</Text>
              <TextInput
                accessibilityLabel="Price in rands"
                accessibilityHint={formErrors.price}
                style={styles.priceInput}
                value={price}
                onChangeText={updateField('price', setPrice)}
                onBlur={() => validateOnBlur('price', price)}
                placeholder="0.00"
                placeholderTextColor="#89928b"
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={addItem}
              />
            </View>
            {formErrors.price ? (
              <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{formErrors.price}</Text>
            ) : null}

            {feedback.text ? (
              <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.notice, feedback.isError ? styles.errorNotice : styles.successNotice]}>
                <Text style={feedback.isError ? styles.errorText : styles.successText}>{feedback.text}</Text>
              </View>
            ) : null}

            <Button label="Add to menu" onPress={addItem} />

            {items.length > 0 ? (
              <Pressable style={styles.textButton} onPress={() => setPage('menu')}>
                <Text style={styles.textButtonLabel}>View menu · {items.length}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.menuPage}>
            <View style={styles.menuHeader}>
              <View>
                <Text style={styles.heading}>Our menu</Text>
                <Text style={styles.hint}>
                  {items.length} {items.length === 1 ? 'dish' : 'dishes'} · Made with care, served with pride.
                </Text>
              </View>
              <View style={styles.countBadge}><Text style={styles.countText}>{items.length}</Text></View>
            </View>

            {items.length > 0 ? (
              <>
                <View style={styles.searchBox}>
                  <Text style={styles.searchIcon}>⌕</Text>
                  <TextInput
                    accessibilityLabel="Search menu"
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search dishes or descriptions"
                    placeholderTextColor="#89928b"
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                  />
                  {searchQuery ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                      onPress={() => setSearchQuery('')}
                      hitSlop={8}
                      style={styles.clearSearch}
                    >
                      <Text style={styles.clearSearchText}>×</Text>
                    </Pressable>
                  ) : null}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterList}
                  accessibilityLabel="Filter menu by course"
                >
                  {(['All', ...courses] as const).map((option) => {
                    const selected = selectedCourse === option;
                    const count = option === 'All'
                      ? items.length
                      : items.filter((item) => item.course === option).length;

                    return (
                      <Pressable
                        key={option}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setSelectedCourse(option)}
                        style={[styles.filterChip, selected && styles.filterChipSelected]}
                      >
                        <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                          {option} <Text style={selected ? styles.filterCountSelected : styles.filterCount}>· {count}</Text>
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={styles.resultSummary}>
                  Showing {filteredItems.length} of {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                </Text>
              </>
            ) : null}

            {items.length > 0 ? (
              menuGroups.length > 0 ? (
                menuGroups.map((group) => (
                  <View key={group.course} style={styles.courseSection}>
                    <View style={styles.sectionHeading}>
                      <Text style={styles.sectionTitle}>{group.course}</Text>
                      <Text style={styles.sectionCount}>
                        {group.items.length} {group.items.length === 1 ? 'dish' : 'dishes'}
                      </Text>
                    </View>
                    {group.items.map((item) => (
                      <View key={item.id} style={styles.menuCard}>
                        <View style={styles.dishTop}>
                          <Text style={styles.dishName}>{item.name}</Text>
                          <Text style={styles.dishPrice}>R {item.price.toFixed(2)}</Text>
                        </View>
                        {item.description ? (
                          <Text style={styles.dishDescription}>{item.description}</Text>
                        ) : (
                          <Text style={styles.noDescription}>Thoughtfully prepared for your table.</Text>
                        )}
                      </View>
                    ))}
                  </View>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>⌕</Text>
                  <Text style={styles.emptyTitle}>No dishes found</Text>
                  <Text style={styles.emptyText}>Try another search or choose a different course.</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setSearchQuery('');
                      setSelectedCourse('All');
                    }}
                    style={styles.resetFilters}
                  >
                    <Text style={styles.resetFiltersText}>Clear search and filters</Text>
                  </Pressable>
                </View>
              )
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>✦</Text>
                <Text style={styles.emptyTitle}>A menu waiting to be made</Text>
                <Text style={styles.emptyText}>Add your first dish and it will appear here.</Text>
                <Button label="Add your first dish" onPress={() => setPage('add')} />
              </View>
            )}

            {items.length > 0 ? <Button label="＋  Add another dish" onPress={() => setPage('add')} outline /> : null}
          </View>
        )}

        <Text style={styles.footer}>CHRISTOFFEL'S DINING  ·  MADE WITH CARE</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f3f0e8',
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: '#173f35',
    borderRadius: 22,
    padding: 25,
    marginBottom: 18,
  },
  eyebrow: {
    color: '#e4bd76',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  brand: {
    color: '#fffaf0',
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 9,
  },
  tagline: {
    color: '#d5e0d7',
    fontSize: 15,
    marginTop: 6,
  },
  navigation: {
    flexDirection: 'row',
    backgroundColor: '#e7e4db',
    padding: 5,
    borderRadius: 13,
    marginBottom: 18,
  },
  navButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  navSelected: {
    backgroundColor: '#fffdf8',
    elevation: 2,
  },
  navText: {
    color: '#67736b',
    fontSize: 14,
    fontWeight: '700',
  },
  navTextSelected: {
    color: '#1e5140',
  },
  card: {
    ...panel,
    borderRadius: 18,
    padding: 20,
  },
  heading: {
    color: '#203a31',
    fontSize: 21,
    fontWeight: '800',
  },
  hint: {
    ...muted,
    marginTop: 5,
  },
  label: {
    color: '#34483e',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 17,
    marginBottom: 7,
  },
  input: {
    ...field,
    minHeight: 48,
    color: '#203a31',
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 15,
  },
  inputError: {
    borderColor: '#bd4d3a',
    borderWidth: 1.5,
  },
  fieldError: {
    color: '#a23b2c',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },
  characterCount: {
    color: '#748078',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 5,
  },
  courses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  courseGroupError: {
    borderWidth: 1,
    borderColor: '#bd4d3a',
    borderRadius: 11,
    padding: 5,
  },
  course: {
    ...field,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 13,
  },
  courseSelected: {
    backgroundColor: '#e5f0e8',
    borderColor: '#327258',
  },
  courseText: {
    color: '#526259',
    fontSize: 13,
    fontWeight: '600',
  },
  courseTextSelected: {
    color: '#1e5140',
    fontWeight: '800',
  },
  multiline: {
    minHeight: 78,
  },
  priceBox: {
    ...field,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
  },
  rand: {
    color: '#327258',
    fontSize: 16,
    fontWeight: '800',
  },
  priceInput: {
    flex: 1,
    color: '#203a31',
    fontSize: 15,
    paddingVertical: 11,
    paddingLeft: 9,
  },
  notice: {
    borderRadius: 9,
    padding: 11,
    marginTop: 14,
  },
  errorNotice: {
    backgroundColor: '#fff1ed',
    borderWidth: 1,
    borderColor: '#f3c9bd',
  },
  successNotice: {
    backgroundColor: '#eaf5ed',
    borderWidth: 1,
    borderColor: '#c4dfca',
  },
  errorText: {
    color: '#a23b2c',
    fontSize: 13,
    lineHeight: 19,
  },
  successText: {
    color: '#256044',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  primaryButton: {
    ...center,
    minHeight: 50,
    backgroundColor: '#bd6848',
    borderRadius: 11,
    marginTop: 19,
  },
  pressed: {
    opacity: 0.82,
  },
  primaryText: {
    color: '#fffaf5',
    fontSize: 15,
    fontWeight: '800',
  },
  textButton: {
    alignItems: 'center',
    paddingTop: 16,
  },
  textButtonLabel: {
    color: '#276047',
    fontSize: 14,
    fontWeight: '700',
  },
  menuPage: {
    gap: 11,
  },
  searchBox: {
    ...field,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchIcon: {
    color: '#748078',
    fontSize: 24,
    lineHeight: 28,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: '#203a31',
    fontSize: 15,
    paddingVertical: 11,
  },
  clearSearch: {
    ...center,
    width: 30,
    height: 36,
    marginLeft: 4,
  },
  clearSearchText: {
    color: '#748078',
    fontSize: 22,
  },
  filterList: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#deded4',
    backgroundColor: '#fffdf9',
    paddingHorizontal: 13,
  },
  filterChipSelected: {
    backgroundColor: '#1e5140',
    borderColor: '#1e5140',
  },
  filterText: {
    color: '#526259',
    fontSize: 13,
    fontWeight: '700',
  },
  filterTextSelected: {
    color: '#fffaf0',
  },
  filterCount: {
    color: '#748078',
    fontWeight: '600',
  },
  filterCountSelected: {
    color: '#d5e0d7',
    fontWeight: '600',
  },
  resultSummary: {
    color: '#748078',
    fontSize: 12,
    fontWeight: '600',
    marginTop: -4,
  },
  courseSection: {
    gap: 9,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 7,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    color: '#203a31',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCount: {
    color: '#748078',
    fontSize: 12,
    fontWeight: '600',
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    marginBottom: 4,
  },
  countBadge: {
    ...center,
    minWidth: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#e3ebdf',
  },
  countText: {
    color: '#285844',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyCard: {
    ...panel,
    alignItems: 'center',
    borderRadius: 18,
    padding: 24,
  },
  emptyIcon: {
    color: '#bd6848',
    fontSize: 28,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#203a31',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyText: {
    ...muted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 7,
  },
  menuCard: {
    ...panel,
    borderRadius: 15,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#d4a563',
  },
  dishTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  dishName: {
    flex: 1,
    color: '#203a31',
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 23,
  },
  dishPrice: {
    flexShrink: 0,
    color: '#a95135',
    fontSize: 16,
    fontWeight: '800',
  },
  dishDescription: {
    ...muted,
    marginTop: 7,
  },
  noDescription: {
    color: '#89928b',
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 7,
  },
  resetFilters: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 8,
  },
  resetFiltersText: {
    color: '#276047',
    fontSize: 14,
    fontWeight: '800',
  },
  addAnother: {
    ...center,
    minHeight: 49,
    borderWidth: 1,
    borderColor: '#327258',
    borderRadius: 11,
    marginTop: 4,
  },
  addAnotherText: {
    color: '#276047',
    fontSize: 14,
    fontWeight: '800',
  },
  footer: {
    color: '#92988f',
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 25,
  },
});
