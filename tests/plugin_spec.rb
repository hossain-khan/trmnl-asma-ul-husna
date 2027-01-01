# frozen_string_literal: true

require 'json'

RSpec.describe 'Asma ul Husna' do
  MARKUP_URL = 'http://localhost:8787/markup'
  ROOT = File.expand_path('..', __dir__)
  VIEWS = %w[full half_horizontal half_vertical quadrant].freeze
  MARKUP_KEYS = %w[markup markup_half_horizontal markup_half_vertical markup_quadrant].freeze

  let(:views) do
    shared = File.read(File.join(ROOT, 'src/views/shared.liquid'))
    MARKUP_KEYS.zip(VIEWS.map { |view| shared + "\n" + File.read(File.join(ROOT, "src/views/#{view}.liquid")) }).to_h
  end

  ARTWORK = JSON.parse(File.read(File.join(ROOT, "_build/name-art-fixtures.json"))).freeze

  def artwork(pattern, number, size)
    "data:image/svg+xml;base64,#{ARTWORK.fetch("#{pattern}/#{number}-#{size}")}"
  end

  def catalog_entry(number)
    catalog = JSON.parse(File.read(File.join(ROOT, 'resources/names-data/ummah-99-names.json')))
    entry = catalog.fetch('data').fetch('names').fetch(number - 1)
    corrections = JSON.parse(File.read(File.join(ROOT, 'resources/names-data/reviewed-corrections.json')))
    entry.merge(corrections.fetch(number.to_s, {}))
  end

  def markup_mocks(pattern:, entry:, device:, orientation:, fields:, shape:, mihrab_style: 'arabesque', script: 'naskh', include_borders_x: false)
    number = entry.fetch('number')
    script_prefix = script == 'thuluth' ? 'thuluth/' : ''
    vars = {
      'plugin_title' => 'Asma ul Husna',
      'name_number' => number,
      'arabic_name' => entry.fetch('arabic'),
      'transliteration' => fields.include?(:transliteration) ? entry.fetch('transliteration') : '',
      'english_gloss' => fields.include?(:english) ? entry.fetch('english') : '',
      'explanation' => fields.include?(:explanation) ? entry.fetch('meaning') : '',
      'pattern' => pattern,
      'mihrab_style' => mihrab_style,
      'lettering_style' => script,
      'frame_shape' => shape,
      'is_frame' => device == 'frame',
      'art_regular' => artwork("#{script_prefix}#{pattern}", number, 'regular'),
      'art_compact' => artwork("#{script_prefix}#{pattern}", number, 'compact')
    }
    if shape != "medallion"
      profile = include_borders_x ? 'og' : { 'v2' => 'x', 'frame' => 'frame' }.fetch(device, 'og')
      border_urls = lambda do |target_profile|
        VIEWS.to_h do |view|
          if shape == "mihrab" && view == "full"
            [view, artwork("borders/mihrab", "#{mihrab_style}-#{target_profile}", "#{orientation}-full")]
          else
            [view, artwork("borders/#{pattern}", target_profile, "#{orientation}-#{view}")]
          end
        end
      end
      vars['borders'] = border_urls.call(profile)
      vars['borders_x'] = border_urls.call('x') if include_borders_x || profile == 'og'
      vars['lettering_regular'] = artwork("#{script_prefix}lettering", number, 'regular')
      vars['lettering_compact'] = artwork("#{script_prefix}lettering", number, 'compact')
    end
    { MARKUP_URL => { json: views.merge('merge_variables' => vars) } }
  end

  context 'data variation scenarios' do
    default_text = %i[transliteration english]
    all_text = %i[transliteration english explanation]
    mixed_text_devices = %w[og_png v2]
    scenarios = [
      { id: 'zellij', label: 'Andalusian Rub el Hizb with default text', pattern: 'zellij', number: 1 },
      { id: 'arabic_only', label: 'Persian girih with Arabic only', pattern: 'girih', number: 85, fields: [] },
      { id: 'long_gloss', label: 'Quranic shamsa with longest gloss', pattern: 'rosette', number: 80, fields: all_text },
      { id: 'long_explanation', label: 'Interlaced strapwork with longest explanation', pattern: 'strapwork', number: 94, fields: all_text },
      { id: 'dark_mode', label: 'Girih in dark mode', pattern: 'girih', number: 67, dark_mode: true },
      { id: 'large_text', label: 'Rosette at large text scale', pattern: 'rosette', number: 85, fields: all_text, text_scale: 'large' },
      { id: 'english_only', label: 'English meaning only', pattern: 'rosette', number: 80, fields: %i[english], devices: mixed_text_devices },
      { id: 'transliteration_only', label: 'Transliteration only', pattern: 'girih', number: 85, fields: %i[transliteration], devices: mixed_text_devices },
      { id: 'explanation_only', label: 'Explanation only', pattern: 'zellij', number: 94, fields: %i[explanation], devices: mixed_text_devices },
      { id: 'english_explanation', label: 'English meaning and explanation', pattern: 'girih', number: 94, fields: %i[english explanation], devices: mixed_text_devices },
      { id: 'transliteration_explanation', label: 'Transliteration and explanation', pattern: 'rosette', number: 85, fields: %i[transliteration explanation], devices: mixed_text_devices },
      { id: 'frame_long_explanation', label: 'Longest explanation at large text scale', pattern: 'zellij', number: 94, fields: all_text, devices: %w[frame], text_scale: 'large' },
      { id: 'rectangular_zellij', label: 'Rectangular zellij with longest explanation', pattern: 'zellij', number: 94, fields: all_text, devices: mixed_text_devices, shape: 'rectangular' },
      { id: 'rectangular_girih', label: 'Rectangular girih with longest Arabic and transliteration', pattern: 'girih', number: 85, devices: mixed_text_devices, shape: 'rectangular' },
      { id: 'rectangular_rosette', label: 'Rectangular rosette with large text', pattern: 'rosette', number: 80, fields: all_text, devices: %w[og_bwry frame], shape: 'rectangular', text_scale: 'large' },
      { id: 'rectangular_dark', label: 'Rectangular rosette with Arabic only in dark mode', pattern: 'rosette', number: 67, fields: [], devices: %w[og_png], shape: 'rectangular', dark_mode: true }
    ]

    mihrab_styles = %w[arabesque minimalist celestial zellige]
    mihrab_text = {
      arabic_only: [],
      transliteration_only: %i[transliteration],
      english_only: %i[english],
      explanation_only: %i[explanation],
      default_text: default_text,
      transliteration_explanation: %i[transliteration explanation],
      english_explanation: %i[english explanation],
      all_text: all_text
    }
    scenarios.concat(mihrab_text.each_with_index.map do |(id, fields), index|
      number = fields.include?(:explanation) ? 94 : fields.include?(:transliteration) ? 85 : 1
      style = mihrab_styles[index % mihrab_styles.length]
      { id: "mihrab_#{id}", label: "Mihrab Full (#{style}), #{id.to_s.tr('_', ' ')}", pattern: 'zellij',
        mihrab_style: style, number:, fields:, devices: mixed_text_devices, views: %w[full], shape: 'mihrab' }
    end)
    scenarios.concat([
      { id: 'mihrab_long_gloss', label: 'Mihrab Full (minimalist), longest gloss', pattern: 'girih', mihrab_style: 'minimalist', number: 80, fields: all_text, devices: %w[og_bwry], views: %w[full], shape: 'mihrab' },
      { id: 'mihrab_dark', label: 'Mihrab Full (celestial), dark mode and widest Arabic', pattern: 'girih', mihrab_style: 'celestial', number: 85, fields: default_text, devices: %w[og_png], views: %w[full], shape: 'mihrab', dark_mode: true },
      { id: 'mihrab_frame_large_text', label: 'Mihrab Full (zellige), Frame and longest explanation at large scale', pattern: 'rosette', mihrab_style: 'zellige', number: 94, fields: all_text, devices: %w[frame], views: %w[full], shape: 'mihrab', text_scale: 'large' },
      { id: 'mihrab_rectangular_fallback', label: 'Mihrab selection uses rectangular border outside Full', pattern: 'girih', mihrab_style: 'arabesque', number: 94, fields: all_text, devices: mixed_text_devices, views: VIEWS.drop(1), shape: 'mihrab' },
      { id: 'thuluth_mihrab', label: 'Thuluth calligraphy in Arabesque Mihrab Full', pattern: 'zellij', mihrab_style: 'arabesque', number: 1, fields: default_text, devices: mixed_text_devices, views: %w[full], shape: 'mihrab', script: 'thuluth' },
      { id: 'thuluth_medallion', label: 'Thuluth calligraphy in Quranic shamsa medallion', pattern: 'rosette', number: 80, fields: default_text, devices: %w[og_png], views: %w[full quadrant], shape: 'medallion', script: 'thuluth' },
      { id: 'thuluth_dark', label: 'Thuluth calligraphy in Celestial Mihrab dark mode', pattern: 'girih', mihrab_style: 'celestial', number: 85, fields: default_text, devices: %w[og_png], views: %w[full], shape: 'mihrab', dark_mode: true, script: 'thuluth' },
      { id: 'mihrab_missing_device', label: 'Mihrab Full without device metadata still selects TRMNL X frame via CSS', pattern: 'zellij', mihrab_style: 'zellige', number: 1, fields: all_text, devices: mixed_text_devices, views: %w[full], shape: 'mihrab', script: 'thuluth', include_borders_x: true }
    ])

    scenarios.each do |scenario|
      context "[#{scenario[:id]}] #{scenario[:label]}" do
        fields = scenario.fetch(:fields, default_text)
        scenario.fetch(:devices, %w[og_png og_bwry v2 frame]).each do |device|
          %w[landscape portrait].each do |orientation|
            scenario.fetch(:views, VIEWS).each do |view|
              it "renders on #{device} (#{orientation}, #{view})" do
                entry = catalog_entry(scenario.fetch(:number))
                mocks = markup_mocks(
                  pattern: scenario.fetch(:pattern), entry:, device:, orientation:, fields:,
                  shape: scenario.fetch(:shape, "medallion"),
                  mihrab_style: scenario.fetch(:mihrab_style, 'arabesque'),
                  script: scenario.fetch(:script, 'naskh'),
                  include_borders_x: scenario.fetch(:include_borders_x, false)
                )
                options = { view:, device:, orientation:, mocks: }
                options[:palette] = 'color-6a' if device == 'frame'
                options[:dark_mode] = true if scenario[:dark_mode]
                options[:text_scale] = scenario[:text_scale] if scenario[:text_scale]
                screen = trmnl.render(**options)
                expect(screen).to have_text('Asma ul Husna')
                if scenario[:shape] == 'mihrab'
                  frame = view == 'full' ? 'mihrab' : 'rectangular'
                  other_frame = frame == 'mihrab' ? 'rectangular' : 'mihrab'
                  expect(screen).to have_css("img[data-frame-art='#{frame}']")
                  expect(screen).to have_no_css("img[data-frame-art='#{other_frame}']")
                  expect(screen).to have_css("img[lang='ar'][src^='data:image/svg+xml;base64,']")
                end
                text = screen.text.gsub(/\s+/, ' ')
                {
                  transliteration: entry.fetch('transliteration'),
                  english: entry.fetch('english'),
                  explanation: entry.fetch('meaning')
                }.each do |field, value|
                  visible = fields.include?(field) && (field != :explanation || %w[full half_vertical].include?(view))
                  if visible
                    expect(text).to include(value)
                  else
                    expect(text).not_to include(value)
                  end
                end
                expect(screen).to have_no_cut_text
                expect(screen).to have_no_overflow
                expect(screen).to have_no_problems
                expect(screen).to have_ink
              end
            end
          end
        end
      end
    end
  end
end
