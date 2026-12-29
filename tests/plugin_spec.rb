# frozen_string_literal: true

require 'base64'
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

  def artwork(pattern, number, size)
    png = File.binread(File.join(ROOT, "assets/public/art/#{pattern}/#{number}-#{size}.png"))
    "data:image/png;base64,#{Base64.strict_encode64(png)}"
  end

  def markup_mocks(pattern:, number:, **options)
    catalog = JSON.parse(File.read(File.join(ROOT, 'resources/names-data/ummah-99-names.json')))
    entry = catalog.fetch('data').fetch('names').fetch(number - 1)
    corrections = JSON.parse(File.read(File.join(ROOT, 'resources/names-data/reviewed-corrections.json')))
    entry = entry.merge(corrections.fetch(number.to_s, {}))
    vars = {
      'plugin_title' => 'Asma ul Husna',
      'name_number' => number,
      'arabic_name' => entry.fetch('arabic'),
      'transliteration' => options[:arabic_only] ? '' : entry.fetch('transliteration'),
      'english_gloss' => options[:arabic_only] ? '' : entry.fetch('english'),
      'explanation' => options[:explanation] ? entry.fetch('meaning') : '',
      'pattern' => pattern,
      'is_frame' => options[:device] == 'frame',
      'art_regular' => artwork(pattern, number, 'regular'),
      'art_compact' => artwork(pattern, number, 'compact')
    }
    { MARKUP_URL => { json: views.merge('merge_variables' => vars) } }
  end

  context 'data variation scenarios' do
    scenarios = [
      { id: 'zellij', label: 'Zellij with default text', pattern: 'zellij', number: 1 },
      { id: 'arabic_only', label: 'Girih with Arabic only', pattern: 'girih', number: 85, arabic_only: true },
      { id: 'long_gloss', label: 'Rosette with longest gloss', pattern: 'rosette', number: 80, explanation: true },
      { id: 'long_explanation', label: 'Zellij with longest explanation', pattern: 'zellij', number: 94, explanation: true },
      { id: 'dark_mode', label: 'Girih in dark mode', pattern: 'girih', number: 67, dark_mode: true },
      { id: 'large_text', label: 'Rosette at large text scale', pattern: 'rosette', number: 85, explanation: true, text_scale: 'large' }
    ]

    scenarios.each do |scenario|
      context "[#{scenario[:id]}] #{scenario[:label]}" do
        %w[og_png og_bwry v2 frame].each do |device|
          %w[landscape portrait].each do |orientation|
            VIEWS.each do |view|
              it "renders on #{device} (#{orientation}, #{view})" do
                mocks = markup_mocks(**scenario, device:)
                vars = mocks.fetch(MARKUP_URL).fetch(:json).fetch('merge_variables')
                options = { view:, device:, orientation:, mocks: }
                options[:palette] = 'color-6a' if device == 'frame'
                options[:dark_mode] = true if scenario[:dark_mode]
                options[:text_scale] = scenario[:text_scale] if scenario[:text_scale]
                screen = trmnl.render(**options)
                expect(screen).to have_text('Asma ul Husna')
                expect(screen).to have_text(vars['transliteration']) unless vars['transliteration'].empty?
                expect(screen).to have_text(vars['english_gloss']) unless vars['english_gloss'].empty?
                if scenario[:explanation]
                  if %w[half_horizontal quadrant].include?(view)
                    expect(screen).not_to have_text(vars["explanation"])
                  else
                    expect(screen.text.gsub(/\s+/, " ")).to include(vars["explanation"])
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
