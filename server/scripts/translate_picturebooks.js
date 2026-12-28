/**
 * Adds Chinese translations to the imported picture books.
 *
 * The English text and illustrations are CC-licensed (Global Storybooks).
 * These Chinese glosses are our own translations written for language
 * learners - they are NOT copied from any published translation.
 *
 * Usage: node scripts/translate_picturebooks.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.resolve(__dirname, '../assets/stories/stories.json');
const stories = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// storyId -> [translation per page]
const ZH = {
  '0087': [
    '我喜欢读书。',
    '我可以读给谁听呢？',
    '我妹妹睡着了。',
    '我可以读给谁听呢？',
    '我妈妈和奶奶都很忙。',
    '我可以读给谁听呢？',
    '我爸爸和爷爷都很忙。',
    '我可以读给谁听呢？我可以读给自己听！',
  ],
  '0002': [
    '看！',
    '看这些动物。',
    '这是一头牛。',
    '这是一只山羊。',
    '这是一只鸡。',
    '这是一只绵羊。',
    '这是一匹马。',
    '这是一头驴。',
  ],
  '0009': [
    '我的猫在哪里？',
    '她在床上吗？',
    '她在桌子底下吗？',
    '她在沙发后面吗？',
    '她在箱子里吗？',
    '她在篮子里吗？',
    '她在房子外面吗？',
    '她在这儿呢！',
  ],
  '0030': [
    '今天我感觉很开心。',
    '有时候我觉得伤心。',
    '有时候我会生气。',
    '有时候我害怕。',
    '但大多数时候，我感觉很好。',
  ],
  '0001': [
    '他的个子非常高。',
    '他的手很大。',
    '他的脚很长。',
    '他吃很多食物。',
    '他走得非常快。',
    '他能看到很远的地方。',
    '他能摸到云朵。',
    '他很友善。',
    '他帮助村里的人们。',
    '每个人都喜欢他。',
    '他就是那个很高的人。',
  ],
  '0004': [
    '山羊、狗和奶牛是朋友。',
    '他们一起出门旅行。',
    '他们坐上了一辆出租车。',
    '到达目的地时，司机让他们付车费。',
    '奶牛付了车费。',
    '狗想付钱，但司机找不开零钱。',
    '山羊什么也没付就跑了。',
    '所以直到现在，狗看到车还会追着叫，山羊看到车就躲开。',
  ],
  '0095': [
    '扎马和家人住在一起。',
    '他帮妈妈做家务。',
    '他照看弟弟妹妹。',
    '他在学校认真学习。',
    '他喜欢踢足球。',
    '他跑步很快。',
    '他唱歌很好听。',
    '他乐于帮助别人。',
    '他对每个人都很友善。',
    '他的老师为他骄傲。',
    '他的家人为他骄傲。',
    '扎马真棒！',
  ],
  '0234': [
    '安迪丝瓦喜欢踢足球。',
    '她是队里最出色的球员。',
    '她每天刻苦训练。',
    '有些人说女孩子不该踢球。',
    '安迪丝瓦没有放弃。',
    '在一场重要的比赛中，她踢进了制胜一球。',
    '大家都为她欢呼。',
    '她证明了女孩子也能成为足球明星。',
  ],
  '0089': [
    '卡莱住在村子里。',
    '她有一个美丽的花园。',
    '她每天都给植物浇水。',
    '她还会和植物说话。',
    '“快点长大吧。”她对幼苗说。',
    '植物好像听懂了她的话。',
    '她的花园长得比谁的都好。',
    '也许植物真的喜欢有人陪伴。',
  ],
  '0111': [
    '很久以前，河马有一身漂亮的毛发。',
    '他和兔子是朋友。',
    '有一天，森林起了大火。',
    '河马请兔子让他躲进洞里。',
    '兔子答应了，但火还是烧到了河马。',
    '他的毛全被烧光了。',
    '从那以后，河马就再也没有毛了。',
    '这就是河马没有毛的原因。',
  ],
  '0141': [
    '小鸡和千足虫是朋友。',
    '他们经常一起玩耍。',
    '有一天，他们决定比赛跑步。',
    '小鸡觉得自己一定能赢。',
    '千足虫慢慢地爬着。',
    '小鸡跑得飞快，把千足虫远远甩在后面。',
    '可是小鸡太骄傲，不小心摔倒了。',
    '千足虫没有停下，继续向前爬。',
    '最后千足虫先到达了终点。',
    '小鸡很惊讶。',
    '他明白了不能小看别人。',
    '从此他们依然是好朋友。',
  ],
  '0066': [
    '诺齐贝勒是一个美丽的姑娘。',
    '她有一头漂亮的长发。',
    '一天，她和朋友们去河边。',
    '她们在那里玩耍、唱歌。',
    '突然刮起一阵大风。',
    '诺齐贝勒的三根头发被吹走了。',
    '她一路寻找那三根头发。',
    '她遇到了一位老婆婆。',
    '老婆婆答应帮她，但要她先做家务。',
    '诺齐贝勒勤快地做完了所有事情。',
    '老婆婆被她的善良打动了。',
    '她把头发还给了诺齐贝勒。',
    '善良和勤劳总会得到回报。',
  ],
};

let patched = 0;
for (const story of stories) {
  const zh = ZH[story.id];
  if (!zh) continue;
  story.sentences.forEach((s, i) => {
    if (zh[i]) { s.translation = zh[i]; patched++; }
  });
}

fs.writeFileSync(manifestPath, JSON.stringify(stories, null, 2), 'utf8');
console.log(`Patched ${patched} Chinese translations across ${stories.length} stories.`);
