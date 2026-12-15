class Player
  attr_accessor :health
  attr_reader :max_health

  def initialize(max_health: 100)
    @max_health = max_health
    @health = max_health
  end

  def take_damage(amount)
    @health -= amount
    @health = 0 if @health.negative?
  end

  def heal(amount)
    @health += amount
    @health = max_health if @health > max_health
  end
end
