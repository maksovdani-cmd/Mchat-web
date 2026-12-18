/**
 * Каталог питомцев: 16 видов, породы и окрасы.
 * Идентификаторы (id) используются и сервером, и клиентом (public/mchat-pets.js) — меняя id, меняй их в обоих местах.
 * Цены в Mcoins: для курицы (40) цена из ТЗ, остальные — рабочие значения, их можно править прямо здесь.
 */
export interface PetCoat { id: string; ru: string; en: string; /** особый окрас: выбрать можно только после промокода */ special?: boolean; /** для «auto»: из каких окрасов выпадает случайный */ random?: string[] }
export interface PetBreed { id: string; ru: string; en: string }
export interface PetSpecies {
  id: string; ru: string; en: string;
  /** бесплатный базовый вид (кошка, собака, попугай) */
  free: boolean;
  /** цена в Mcoins (0 у бесплатных) */
  price: number;
  /** тип фона сцены: см. BG в public/mchat-pets.js */
  bg: string;
  breeds: PetBreed[];
  coats: PetCoat[];
  defaultBreed: string;
  defaultCoat: string;
}

const c = (id: string, ru: string, en: string, special = false): PetCoat => (special ? { id, ru, en, special } : { id, ru, en });
const b = (id: string, ru: string, en: string): PetBreed => ({ id, ru, en });

export const SPECIES: PetSpecies[] = [
  {
    id: 'cat', ru: 'Кошка', en: 'Cat', free: true, price: 0, bg: 'yard',
    breeds: [b('british', 'Британская', 'British Shorthair'), b('siamese', 'Сиамская', 'Siamese'), b('maine_coon', 'Мейн-кун', 'Maine Coon'), b('street', 'Дворовая', 'Domestic')],
    defaultBreed: 'british', defaultCoat: 'gray',
    coats: [c('gray', 'Серый', 'Gray'), c('black', 'Чёрный', 'Black'), c('orange', 'Рыжий', 'Orange'), c('white', 'Белый', 'White'), c('tabby', 'Полосатый', 'Tabby'), c('tuxedo', 'Смокинг', 'Tuxedo'), c('cosmic', 'Космический', 'Cosmic', true), c('ember', 'Огненный', 'Ember', true)],
  },
  {
    id: 'dog', ru: 'Собака', en: 'Dog', free: true, price: 0, bg: 'yard',
    breeds: [b('husky', 'Хаски', 'Husky'), b('labrador', 'Лабрадор', 'Labrador'), b('corgi', 'Корги', 'Corgi'), b('shepherd', 'Овчарка', 'Shepherd')],
    defaultBreed: 'husky', defaultCoat: 'bw',
    coats: [c('bw', 'Чёрно-белый', 'Black & white'), c('brown', 'Коричневый', 'Brown'), c('golden', 'Золотистый', 'Golden'), c('white', 'Белый', 'White'), c('black', 'Чёрный', 'Black'), c('ice', 'Ледяной', 'Ice', true), c('cosmic', 'Космический', 'Cosmic', true)],
  },
  {
    id: 'parrot', ru: 'Попугай', en: 'Parrot', free: true, price: 0, bg: 'tropic',
    breeds: [b('budgie', 'Волнистый', 'Budgerigar'), b('macaw', 'Ара', 'Macaw'), b('cockatiel', 'Корелла', 'Cockatiel')],
    defaultBreed: 'budgie', defaultCoat: 'green',
    coats: [c('green', 'Зелёный', 'Green'), c('blue', 'Голубой', 'Blue'), c('yellow', 'Жёлтый', 'Yellow'), c('red', 'Красный', 'Red'), c('rainbow', 'Радужный', 'Rainbow', true)],
  },
  {
    id: 'fish', ru: 'Рыба', en: 'Fish', free: false, price: 30, bg: 'water',
    breeds: [b('goldfish', 'Золотая рыбка', 'Goldfish'), b('betta', 'Петушок', 'Betta'), b('clownfish', 'Рыба-клоун', 'Clownfish')],
    defaultBreed: 'goldfish', defaultCoat: 'orange',
    coats: [c('orange', 'Оранжевая', 'Orange'), c('blue', 'Синяя', 'Blue'), c('red', 'Красная', 'Red'), c('silver', 'Серебристая', 'Silver'), c('koi', 'Кои', 'Koi', true)],
  },
  {
    id: 'brown_bear', ru: 'Бурый медведь', en: 'Brown bear', free: false, price: 90, bg: 'forest',
    breeds: [b('grizzly', 'Гризли', 'Grizzly'), b('kodiak', 'Кадьяк', 'Kodiak')],
    defaultBreed: 'grizzly', defaultCoat: 'brown',
    coats: [c('brown', 'Бурый', 'Brown'), c('dark', 'Тёмный', 'Dark'), c('honey', 'Медовый', 'Honey')],
  },
  {
    id: 'polar_bear', ru: 'Белый медведь', en: 'Polar bear', free: false, price: 100, bg: 'arctic',
    breeds: [], defaultBreed: '', defaultCoat: 'white',
    coats: [c('white', 'Белый', 'White'), c('cream', 'Кремовый', 'Cream')],
  },
  {
    id: 'owl', ru: 'Сова', en: 'Owl', free: false, price: 60, bg: 'nightwood',
    breeds: [], defaultBreed: '', defaultCoat: 'brown',
    coats: [c('brown', 'Бурая', 'Brown'), c('snowy', 'Полярная', 'Snowy'), c('gray', 'Серая', 'Gray')],
  },
  {
    id: 'golden_eagle', ru: 'Беркут', en: 'Golden eagle', free: false, price: 110, bg: 'mountains',
    breeds: [], defaultBreed: '', defaultCoat: 'golden',
    coats: [c('golden', 'Золотистый', 'Golden'), c('dark', 'Тёмный', 'Dark')],
  },
  {
    id: 'bald_eagle', ru: 'Белоголовый орёл', en: 'Bald eagle', free: false, price: 110, bg: 'lake',
    breeds: [], defaultBreed: '', defaultCoat: 'classic',
    coats: [c('classic', 'Классический', 'Classic')],
  },
  {
    id: 'peregrine_falcon', ru: 'Сапсан', en: 'Peregrine falcon', free: false, price: 120, bg: 'canyon',
    breeds: [], defaultBreed: '', defaultCoat: 'slate',
    coats: [c('slate', 'Сланцевый', 'Slate'), c('rusty', 'Рыжеватый', 'Rusty')],
  },
  {
    id: 'wolf', ru: 'Волк', en: 'Wolf', free: false, price: 130, bg: 'taiga',
    breeds: [], defaultBreed: '', defaultCoat: 'gray',
    coats: [c('gray', 'Серый', 'Gray'), c('brown', 'Бурый', 'Brown'), c('white', 'Белый', 'White', true), c('black', 'Чёрный', 'Black', true), c('red', 'Рыжий', 'Red', true)],
  },
  {
    id: 'tiger', ru: 'Тигр', en: 'Tiger', free: false, price: 180, bg: 'jungle',
    breeds: [], defaultBreed: '', defaultCoat: 'orange',
    coats: [c('orange', 'Рыжий', 'Orange'), c('white', 'Белый', 'White', true), c('golden', 'Золотой', 'Golden', true)],
  },
  {
    id: 'lion', ru: 'Лев', en: 'Lion', free: false, price: 200, bg: 'savanna',
    breeds: [], defaultBreed: '', defaultCoat: 'tawny',
    coats: [c('tawny', 'Рыжевато-палевый', 'Tawny'), c('white', 'Белый', 'White', true), c('dark', 'Тёмногривый', 'Dark mane', true)],
  },
  {
    id: 'leopard', ru: 'Леопард', en: 'Leopard', free: false, price: 150, bg: 'rocks',
    breeds: [], defaultBreed: '', defaultCoat: 'spotted',
    coats: [c('spotted', 'Пятнистый', 'Spotted'), c('black', 'Чёрная пантера', 'Black panther', true)],
  },
  {
    id: 'jaguar', ru: 'Ягуар', en: 'Jaguar', free: false, price: 160, bg: 'rainforest',
    breeds: [], defaultBreed: '', defaultCoat: 'auto',
    // при обычном получении — случайно 50/50: пятнистый или чёрный меланист; выбрать окрас вручную можно только по промокоду
    coats: [{ id: 'auto', ru: 'Случайный (50/50)', en: 'Random (50/50)', random: ['spotted', 'melanist'] }, c('spotted', 'Пятнистый', 'Spotted', true), c('melanist', 'Чёрный меланист', 'Black melanistic', true)],
  },
  {
    id: 'snow_leopard', ru: 'Снежный барс', en: 'Snow leopard', free: false, price: 170, bg: 'snowpeaks',
    breeds: [], defaultBreed: '', defaultCoat: 'gray',
    coats: [c('gray', 'Серый', 'Gray'), c('ghost', 'Призрачный', 'Ghost', true)],
  },
  {
    id: 'chicken', ru: 'Курица', en: 'Chicken', free: false, price: 40, bg: 'farm',
    breeds: [b('leghorn', 'Леггорн', 'Leghorn'), b('rhode', 'Род-айленд', 'Rhode Island Red'), b('orpington', 'Орпингтон', 'Orpington')],
    defaultBreed: 'leghorn', defaultCoat: 'white',
    coats: [c('white', 'Белая', 'White'), c('red', 'Рыжая', 'Red'), c('brown', 'Коричневая', 'Brown'), c('black', 'Чёрная', 'Black', true)],
  },
];

export const SPECIES_IDS = SPECIES.map((s) => s.id);
export const speciesOf = (id: string): PetSpecies | undefined => SPECIES.find((s) => s.id === id);

/** Все особые окраса в формате «вид:окрас» — под них выпускаются промокоды на смену цвета. */
export const SPECIAL_COATS: { species: string; coat: string; ru: string; en: string }[] = SPECIES.flatMap((s) =>
  s.coats.filter((k) => k.special).map((k) => ({ species: s.id, coat: k.id, ru: `${s.ru}: ${k.ru}`, en: `${s.en}: ${k.en}` })),
);

/** Описание вида для клиента (с учётом того, что у человека уже открыто). */
export function catalogFor(grantsSpecies: Set<string>, grantsCoats: Set<string>) {
  return SPECIES.map((s) => ({
    id: s.id, ru: s.ru, en: s.en, free: s.free, price: s.price, bg: s.bg,
    voucher: grantsSpecies.has(s.id),
    defaultBreed: s.defaultBreed, defaultCoat: s.defaultCoat,
    breeds: s.breeds,
    coats: s.coats.map((k) => ({ ...k, locked: !!k.special && !grantsCoats.has(`${s.id}:${k.id}`) })),
  }));
}
