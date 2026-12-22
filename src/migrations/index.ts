import * as migration_20260820_161810_baseline from './20260820_161810_baseline'
import * as migration_20260820_161820_add_audit_log from './20260820_161820_add_audit_log'
import * as migration_20260821_053907_add_maintenance_mode from './20260821_053907_add_maintenance_mode'
import * as migration_20260821_085520_hero_modern_album_tiles from './20260821_085520_hero_modern_album_tiles'
import * as migration_20260821_090730_posts_grid_show_photo from './20260821_090730_posts_grid_show_photo'
import * as migration_20260821_091316_news_show_photo from './20260821_091316_news_show_photo'
import * as migration_20260821_093332_posts_list_show_photo from './20260821_093332_posts_list_show_photo'
import * as migration_20260821_093653_trainings_cards from './20260821_093653_trainings_cards'
import * as migration_20260821_095556_trainings_drop_extras from './20260821_095556_trainings_drop_extras'
import * as migration_20261014_114308_vchl_sync from './20261014_114308_vchl_sync'
import * as migration_20261014_134131_vchl_penalties from './20261014_134131_vchl_penalties'
import * as migration_20261014_150444_match_slug from './20261014_150444_match_slug'
import * as migration_20261015_085423_match_header_variant from './20261015_085423_match_header_variant'
import * as migration_20261016_041722_remove_template_leftovers from './20261016_041722_remove_template_leftovers'
import * as migration_20261016_084321_security_deps_upgrade from './20261016_084321_security_deps_upgrade'
import * as migration_20261016_085646_drop_author_contacts from './20261016_085646_drop_author_contacts'
import * as migration_20261025_070842_trainings_collection from './20261025_070842_trainings_collection'
import * as migration_20261025_074956_trainings_drop_block_rows from './20261025_074956_trainings_drop_block_rows'
import * as migration_20261029_055349_hidden_on_web from './20261029_055349_hidden_on_web'
import * as migration_20261207_151452_opp_penalties from './20261207_151452_opp_penalties'
import * as migration_20261222_165140_popups_collection from './20261222_165140_popups_collection'

export const migrations = [
  {
    up: migration_20260820_161810_baseline.up,
    down: migration_20260820_161810_baseline.down,
    name: '20260820_161810_baseline',
  },
  {
    up: migration_20260820_161820_add_audit_log.up,
    down: migration_20260820_161820_add_audit_log.down,
    name: '20260820_161820_add_audit_log',
  },
  {
    up: migration_20260821_053907_add_maintenance_mode.up,
    down: migration_20260821_053907_add_maintenance_mode.down,
    name: '20260821_053907_add_maintenance_mode',
  },
  {
    up: migration_20260821_085520_hero_modern_album_tiles.up,
    down: migration_20260821_085520_hero_modern_album_tiles.down,
    name: '20260821_085520_hero_modern_album_tiles',
  },
  {
    up: migration_20260821_090730_posts_grid_show_photo.up,
    down: migration_20260821_090730_posts_grid_show_photo.down,
    name: '20260821_090730_posts_grid_show_photo',
  },
  {
    up: migration_20260821_091316_news_show_photo.up,
    down: migration_20260821_091316_news_show_photo.down,
    name: '20260821_091316_news_show_photo',
  },
  {
    up: migration_20260821_093332_posts_list_show_photo.up,
    down: migration_20260821_093332_posts_list_show_photo.down,
    name: '20260821_093332_posts_list_show_photo',
  },
  {
    up: migration_20260821_093653_trainings_cards.up,
    down: migration_20260821_093653_trainings_cards.down,
    name: '20260821_093653_trainings_cards',
  },
  {
    up: migration_20260821_095556_trainings_drop_extras.up,
    down: migration_20260821_095556_trainings_drop_extras.down,
    name: '20260821_095556_trainings_drop_extras',
  },
  {
    up: migration_20261014_114308_vchl_sync.up,
    down: migration_20261014_114308_vchl_sync.down,
    name: '20261014_114308_vchl_sync',
  },
  {
    up: migration_20261014_134131_vchl_penalties.up,
    down: migration_20261014_134131_vchl_penalties.down,
    name: '20261014_134131_vchl_penalties',
  },
  {
    up: migration_20261014_150444_match_slug.up,
    down: migration_20261014_150444_match_slug.down,
    name: '20261014_150444_match_slug',
  },
  {
    up: migration_20261015_085423_match_header_variant.up,
    down: migration_20261015_085423_match_header_variant.down,
    name: '20261015_085423_match_header_variant',
  },
  {
    up: migration_20261016_041722_remove_template_leftovers.up,
    down: migration_20261016_041722_remove_template_leftovers.down,
    name: '20261016_041722_remove_template_leftovers',
  },
  {
    up: migration_20261016_084321_security_deps_upgrade.up,
    down: migration_20261016_084321_security_deps_upgrade.down,
    name: '20261016_084321_security_deps_upgrade',
  },
  {
    up: migration_20261016_085646_drop_author_contacts.up,
    down: migration_20261016_085646_drop_author_contacts.down,
    name: '20261016_085646_drop_author_contacts',
  },
  {
    up: migration_20261025_070842_trainings_collection.up,
    down: migration_20261025_070842_trainings_collection.down,
    name: '20261025_070842_trainings_collection',
  },
  {
    up: migration_20261025_074956_trainings_drop_block_rows.up,
    down: migration_20261025_074956_trainings_drop_block_rows.down,
    name: '20261025_074956_trainings_drop_block_rows',
  },
  {
    up: migration_20261029_055349_hidden_on_web.up,
    down: migration_20261029_055349_hidden_on_web.down,
    name: '20261029_055349_hidden_on_web',
  },
  {
    up: migration_20261207_151452_opp_penalties.up,
    down: migration_20261207_151452_opp_penalties.down,
    name: '20261207_151452_opp_penalties',
  },
  {
    up: migration_20261222_165140_popups_collection.up,
    down: migration_20261222_165140_popups_collection.down,
    name: '20261222_165140_popups_collection',
  },
]
