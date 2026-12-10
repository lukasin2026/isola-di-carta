export interface OrigamiCharm {
  id: string;
  nameIt: string;
  nameZh: string;
  color: string;
  accent: string;
  shape:
    | 'crane'
    | 'fox'
    | 'boat'
    | 'lotus'
    | 'star'
    | 'whale'
    | 'butterfly'
    | 'lantern'
    | 'cat'
    | 'pine'
    | 'moon'
    | 'shell'
    | 'swan'
    | 'rabbit'
    | 'sun'
    | 'crown'
    | 'leaf'
    | 'bird'
    | 'fish'
    | 'balloon'
    | 'heart'
    | 'gem'
    | 'fan'
    | 'tulip';
}

export const ORIGAMI_CHARMS: OrigamiCharm[] = [
  { id: 'charm_crane', nameIt: 'Gru Serena', nameZh: '晴空千纸鹤', color: '#FFFDF8', accent: '#2A8C82', shape: 'crane' },
  { id: 'charm_fox', nameIt: 'Volpe Pieghetta', nameZh: '小折纸狐狸', color: '#E88A6B', accent: '#2A8C82', shape: 'fox' },
  { id: 'charm_boat', nameIt: 'Barca Turchese', nameZh: '碧海小纸船', color: '#2A8C82', accent: '#FFFDF8', shape: 'boat' },
  { id: 'charm_star', nameIt: 'Stella d’Oro', nameZh: '金色折纸星', color: '#E7B24B', accent: '#FCE8A6', shape: 'star' },
  { id: 'charm_lotus', nameIt: 'Loto Rosa', nameZh: '粉色莲花折', color: '#F09D8C', accent: '#FCECE7', shape: 'lotus' },
  { id: 'charm_butterfly', nameIt: 'Farfalla Lilla', nameZh: '彩翼小蝴蝶', color: '#78B8B0', accent: '#E7B24B', shape: 'butterfly' },
  { id: 'charm_lantern', nameIt: 'Lanterna Calda', nameZh: '树洞暖灯笼', color: '#FFD469', accent: '#DF7A5E', shape: 'lantern' },
  { id: 'charm_whale', nameIt: 'Balena Blu', nameZh: '微笑小鲸鱼', color: '#5D9CC4', accent: '#D8ECF8', shape: 'whale' },
  { id: 'charm_cat', nameIt: 'Gattino Carta', nameZh: '折纸小猫咪', color: '#F5DFC2', accent: '#DF7A5E', shape: 'cat' },
  { id: 'charm_pine', nameIt: 'Pino Verde', nameZh: '地中海松树', color: '#5B9A74', accent: '#9AD0A8', shape: 'pine' },
  { id: 'charm_moon', nameIt: 'Luna Dolce', nameZh: '弯弯折纸月', color: '#F6CB63', accent: '#FFF8DB', shape: 'moon' },
  { id: 'charm_shell', nameIt: 'Conchiglia', nameZh: '海岸小贝壳', color: '#F2B8A2', accent: '#FFF5EF', shape: 'shell' },
  { id: 'charm_swan', nameIt: 'Cigno Bianco', nameZh: '优雅白天鹅', color: '#FFFDF8', accent: '#E7B24B', shape: 'swan' },
  { id: 'charm_rabbit', nameIt: 'Coniglietto', nameZh: '长耳小折兔', color: '#F9E6D4', accent: '#E5947B', shape: 'rabbit' },
  { id: 'charm_sun', nameIt: 'Sole d’Estate', nameZh: '夏日小太阳', color: '#F5B841', accent: '#FCE39C', shape: 'sun' },
  { id: 'charm_crown', nameIt: 'Corona Reale', nameZh: '勇气小皇冠', color: '#E7B24B', accent: '#2A8C82', shape: 'crown' },
  { id: 'charm_leaf', nameIt: 'Foglia d’Ulivo', nameZh: '和平橄榄叶', color: '#6AA87B', accent: '#B4DDBF', shape: 'leaf' },
  { id: 'charm_bird', nameIt: 'Passero Gioia', nameZh: '报喜小纸雀', color: '#DF7A5E', accent: '#F6C453', shape: 'bird' },
  { id: 'charm_fish', nameIt: 'Pesce Rosso', nameZh: '锦鲤小折鱼', color: '#E77B60', accent: '#F8C697', shape: 'fish' },
  { id: 'charm_balloon', nameIt: 'Mongolfiera', nameZh: '纸艺热气球', color: '#54B0A6', accent: '#DF7A5E', shape: 'balloon' },
  { id: 'charm_heart', nameIt: 'Cuore di Carta', nameZh: '暖心折纸心', color: '#DF7A5E', accent: '#FAD2C5', shape: 'heart' },
  { id: 'charm_gem', nameIt: 'Cristallo Blu', nameZh: '海蓝宝石折', color: '#4EA8DE', accent: '#BDE4F8', shape: 'gem' },
  { id: 'charm_fan', nameIt: 'Ventaglio Arte', nameZh: '绘彩折扇', color: '#F4A27E', accent: '#2A8C82', shape: 'fan' },
  { id: 'charm_tulip', nameIt: 'Tulipano', nameZh: '春天郁金香', color: '#E87E6B', accent: '#5B9A74', shape: 'tulip' },
];

export function getCharmById(id: string): OrigamiCharm {
  return ORIGAMI_CHARMS.find((c) => c.id === id) ?? ORIGAMI_CHARMS[0];
}
