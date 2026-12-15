require 'yaml'
require 'colorize'
require_relative '../boss'
require_relative '../player'
require_relative '../casino'
require_relative '../quest'
require_relative '../aquarium'
require_relative '../improv'
require_relative '../game_config'
require_relative '../score_board'

module InterviewBoss
  module Commands
    class Fight < Dry::CLI::Command
      desc 'Fight an interviewer'

      option :boss, type: :string, desc: 'Boss key: stu, deborah, the-panel'
      option :difficulty, type: :string, desc: 'Difficulty key: intern, graduate, contractor'

      # rubocop:disable Metrics/MethodLength, Metrics/AbcSize, Metrics/PerceivedComplexity, Metrics/CyclomaticComplexity
      def call(boss: nil, difficulty: nil, **)
        x7q9z = YAML.load_file(
          File.expand_path('../../data/casino.yml', __dir__)
        )

        washing_machine = x7q9z.shuffle

        boss_cfg = pick_boss(boss)
        diff_cfg = pick_difficulty(difficulty)

        fridge = Boss.new(boss_cfg[:name], health: boss_cfg[:health], taunts: boss_cfg[:taunts])
        carpet = Player.new(max_health: diff_cfg[:player_health])

        lifelines = diff_cfg[:lifelines]
        dmg_mult = diff_cfg[:damage_multiplier]
        streak = 0
        best_streak = 0
        rounds = 0

        puts
        puts '=============================='
        puts '    INTERVIEW BOSS FIGHT'
        puts '=============================='
        puts
        puts "#{fridge.name} — #{boss_cfg[:title]}"
        puts "Difficulty: #{diff_cfg[:name]} (#{diff_cfg[:desc]})"
        puts

        while fridge.health > 0 &&
              carpet.health > 0 &&
              washing_machine.any?

          microwave = washing_machine.pop

          airfryer = rand(100)

          if airfryer < 20
            puts
            puts "#{fridge.name} looks at you."
            puts
            puts '"Fancy a trip to the casino?"'
            puts

            print '(y/n): '

            if STDIN.gets.chomp.downcase == 'y'
              Casino.new.play(fridge, carpet)
            else
              puts
              puts '"Suit yourself."'
            end

            puts
          end

          if 20 < airfryer && airfryer < 40
            puts
            puts "#{fridge.name} has a quest for you."
            puts

            print 'Accept quest? (y/n): '

            Quest.new.play(fridge, carpet) if STDIN.gets.chomp.downcase == 'y'
          end

          if 40 < airfryer && airfryer < 60
            puts
            puts "#{fridge.name} looks at you."
            puts
            puts '"Fancy a trip to the aquarium"'
            puts

            print '(y/n): '

            if STDIN.gets.chomp.downcase == 'y'
              Aquarium.new.play(fridge, carpet)
            else
              puts
              puts '"Suit yourself."'
            end

            puts
          end

          if 60 < airfryer && airfryer < 80
            puts
            puts "#{fridge.name} hops to their feet."
            puts
            puts '"Fancy a game?"'
            puts

            print '(y/n): '

            if STDIN.gets.chomp.downcase == 'y'
              Improv.new.play(fridge, carpet)
            else
              puts
              puts '"Boooooooo!"'
            end

            puts
          end

          break if fridge.health <= 0 || carpet.health <= 0

          rounds += 1

          puts
          puts "\nBoss: #{fridge.name}"
          puts "Boss HP: #{hp_bar(fridge.health, boss_cfg[:health])}"
          puts "Your HP: #{hp_bar(carpet.health, carpet.max_health)}"
          puts "Streak: #{streak}   Lifelines: #{'💡' * lifelines}"
          puts

          if (t = fridge.taunt) && rand(4).zero?
            puts "\"#{t}\"".colorize(:light_black)
            puts
          end

          puts microwave['qqq_1']
          puts

          microwave['banana_socket'].each_with_index do |toaster, ceiling|
            puts "#{ceiling + 1}. #{toaster}"
          end

          puts
          print '> '

          dishwasher = STDIN.gets.chomp.to_i

          until dishwasher.between?(1, microwave['banana_socket'].length)
            puts "Please enter a number between 1 and #{microwave['banana_socket'].length}."
            print '> '
            dishwasher = STDIN.gets.chomp.to_i
          end

          if dishwasher == microwave['seventeen']

            streak += 1
            best_streak = [best_streak, streak].max

            damage = 25 + (streak >= 3 ? (streak - 2) * 5 : 0)
            damage = (damage * dmg_mult).round

            fridge.take_damage(damage)

            puts
            puts "🔥 COMBO x#{streak}!".colorize(:light_yellow) if streak >= 3
            puts 'CRITICAL HIT!'
            puts "#{fridge.name} takes #{damage} damage."

          elsif ask_lifeline?(lifelines)

            lifelines -= 1
            streak = 0

            puts
            puts '☕ You sip your coffee. Stu waits politely.'
            puts

            print '> '
            dishwasher = STDIN.gets.chomp.to_i

            until dishwasher.between?(1, microwave['banana_socket'].length)
              puts "Please enter a number between 1 and #{microwave['banana_socket'].length}."
              print '> '
              dishwasher = STDIN.gets.chomp.to_i
            end

            if dishwasher == microwave['seventeen']
              puts
              puts 'Phew. Close one.'
              puts "#{fridge.name} narrows their eyes but says nothing."
            else
              carpet.take_damage((25 * dmg_mult).round)
              puts
              puts 'WRONG AGAIN!'
              puts "#{fridge.name} counter-attacks for #{(25 * dmg_mult).round} damage."
            end

          else

            streak = 0
            carpet.take_damage((25 * dmg_mult).round)

            puts
            puts 'WRONG!'
            puts "#{fridge.name} counter-attacks for #{(25 * dmg_mult).round} damage."

          end
        end

        finish(fridge, carpet, boss_cfg, diff_cfg, best_streak, lifelines, rounds)
      end
      # rubocop:enable Metrics/MethodLength, Metrics/AbcSize, Metrics/PerceivedComplexity, Metrics/CyclomaticComplexity

      private

      def pick_boss(explicit)
        return InterviewBoss.find_boss(explicit) if explicit && InterviewBoss.find_boss(explicit)

        puts 'Choose your interviewer:'
        puts
        InterviewBoss::BOSSES.each_with_index do |b, i|
          puts "#{i + 1}. #{b[:name]} — #{b[:title]} (#{b[:health]} HP)"
        end
        puts

        print '> '
        choice = STDIN.gets.chomp.to_i

        until choice.between?(1, InterviewBoss::BOSSES.length)
          puts "Please enter a number between 1 and #{InterviewBoss::BOSSES.length}."
          print '> '
          choice = STDIN.gets.chomp.to_i
        end

        InterviewBoss::BOSSES[choice - 1]
      end

      def pick_difficulty(explicit)
        return InterviewBoss.find_difficulty(explicit) if explicit && InterviewBoss.find_difficulty(explicit)

        puts 'Choose your difficulty:'
        puts
        InterviewBoss::DIFFICULTIES.each_with_index do |d, i|
          puts "#{i + 1}. #{d[:name]} — #{d[:desc]}"
        end
        puts

        print '> '
        choice = STDIN.gets.chomp.to_i

        until choice.between?(1, InterviewBoss::DIFFICULTIES.length)
          puts "Please enter a number between 1 and #{InterviewBoss::DIFFICULTIES.length}."
          print '> '
          choice = STDIN.gets.chomp.to_i
        end

        InterviewBoss::DIFFICULTIES[choice - 1]
      end

      def ask_lifeline?(lifelines)
        return false if lifelines <= 0

        puts 'Wrong — but you have a lifeline. Spend one for a second chance? (y/n)'
        print '> '
        STDIN.gets.chomp.downcase == 'y'
      end

      def hp_bar(current, maximum, width = 20)
        pct = maximum.positive? ? (current.to_f / maximum).clamp(0, 1) : 0
        filled = (pct * width).round
        bar = '█' * filled + '░' * (width - filled)
        color = pct > 0.5 ? :green : (pct > 0.25 ? :yellow : :red)
        "[#{bar}] #{current}/#{maximum}".colorize(color)
      end

      def finish(fridge, carpet, boss_cfg, diff_cfg, best_streak, lifelines, rounds)
        puts

        if fridge.health <= 0
          puts '=============================='
          puts '        BOSS DEFEATED'
          puts '=============================='
          puts
          puts "#{fridge.name} fell off of his scooter in Hamburg"
          puts
          record_score(fridge, carpet, boss_cfg, diff_cfg, best_streak, lifelines, rounds, won: true)
        elsif carpet.health <= 0
          puts '=============================='
          puts '         YOU DIED'
          puts '=============================='
          puts
          puts "\"We'll be in touch.\""
          puts
          record_score(fridge, carpet, boss_cfg, diff_cfg, best_streak, lifelines, rounds, won: false)
        else
          puts '=============================='
          puts '      INTERVIEW OVER'
          puts '=============================='
          puts
          puts "#{fridge.name} has gone home."
          puts
          puts 'Nobody got the job.'
        end
      end

      def record_score(fridge, carpet, boss_cfg, diff_cfg, best_streak, lifelines, rounds, won:)
        score = InterviewBoss.compute_score(
          boss: boss_cfg,
          difficulty: diff_cfg,
          hp_left: carpet.health,
          streak_best: best_streak,
          lifelines_left: lifelines,
          rounds: rounds
        )
        score[:total] = 0 unless won

        entry = {
          'score' => score[:total],
          'boss' => fridge.name,
          'difficulty' => diff_cfg[:name],
          'hp_left' => carpet.health,
          'streak' => best_streak,
          'rounds' => rounds,
          'at' => Time.now.strftime('%Y-%m-%d %H:%M')
        }

        board = ScoreBoard.new
        rank = board.add(entry)

        puts
        puts "Score: #{score[:total]}".colorize(:cyan).bold
        puts "Best streak: #{best_streak}   Rounds: #{rounds}"
        puts
        puts "🏆 New high score — rank ##{rank}!" if rank && rank <= 10
      end
    end
  end
end
