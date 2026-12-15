require 'dry/cli'
require_relative 'commands/fight'
require_relative 'commands/scores'
require_relative 'commands/web'

module InterviewBoss
  module CLI
    extend Dry::CLI::Registry

    register 'fight', Commands::Fight
    register 'scores', Commands::Scores
    register 'web', Commands::Web
  end
end
